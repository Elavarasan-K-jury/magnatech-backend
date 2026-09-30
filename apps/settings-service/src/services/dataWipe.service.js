'use strict'

const { execFile } = require('child_process')
const fs = require('fs')
const path = require('path')
const { Pool } = require('pg')
const { AppError } = require('@aerospace/shared-utils')
const { DataWipe } = require('../models')
const { config } = require('../config')

let pool = null
function getPool() {
  if (!pool) {
    pool = new Pool({
      host: config.db.host,
      port: config.db.port,
      user: config.db.user,
      password: config.db.password,
      database: config.db.name,
      max: 2,
    })
  }
  return pool
}

const KEEP_TABLES = new Set([
  'users', 'roles', 'permissions', 'role_permissions', 'user_permissions',
  'departments', 'login_logs', 'storage_configs', 'security_audit',
  'data_wipes', 'sequelizemeta',
])

const RETENTION_DAYS = 15
const DUMP_DIR = path.resolve(__dirname, '../../data-wipes')
const FILE_UPLOADS_DIR = path.resolve(__dirname, '../../../file-service/uploads')
const BIN_DIRS = ['/usr/bin', '/usr/local/bin', '/opt/homebrew/bin', '/usr/lib/postgresql/16/bin', '/usr/lib/postgresql/15/bin', '/usr/lib/postgresql/14/bin']

function resolveBin(name) {
  for (const dir of BIN_DIRS) {
    const p = path.join(dir, name)
    if (fs.existsSync(p)) return p
  }
  return name
}

function run(cmd, args, { tolerate } = {}) {
  return new Promise((resolve, reject) => {
    execFile(cmd, args, {
      env: { ...process.env, PGPASSWORD: config.db.password },
      maxBuffer: 1024 * 1024 * 512,
    }, (err, _stdout, stderr) => {
      if (!err) return resolve()
      const text = (stderr || err.message || '').trim()
      if (tolerate && tolerate(text)) {
        console.warn(`[dataWipe] ${path.basename(cmd)} completed with tolerated warnings:\n${text}`)
        return resolve()
      }
      reject(new AppError(500, `${path.basename(cmd)} failed: ${text.split('\n').slice(-3).join(' ')}`))
    })
  })
}

function stashDirFor(id) {
  return `${FILE_UPLOADS_DIR}.wipe-${id}`
}

async function getBusinessTables() {
  const { rows } = await getPool().query(
    "SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' AND table_type = 'BASE TABLE'"
  )
  return rows.map((r) => r.table_name).filter((t) => !KEEP_TABLES.has(t.toLowerCase())).sort()
}

async function truncateBusiness(tables) {
  if (!tables.length) return
  await getPool().query(`TRUNCATE TABLE ${tables.map((t) => `"${t}"`).join(', ')} RESTART IDENTITY CASCADE`)
}

async function dumpAll(dumpPath) {
  const args = [
    '-h', config.db.host, '-p', String(config.db.port), '-U', config.db.user, '-d', config.db.name,
    '--data-only', '-Fc', '-f', dumpPath,
  ]
  for (const t of KEEP_TABLES) args.push(`--exclude-table=public.${t}`)
  await run(resolveBin('pg_dump'), args)
}

async function restoreDump(dumpPath) {
  if (!fs.existsSync(dumpPath)) throw new AppError(500, 'Backup file for this wipe is missing; cannot restore')
  const args = [
    '-h', config.db.host, '-p', String(config.db.port), '-U', config.db.user, '-d', config.db.name,
    '--data-only', dumpPath,
  ]
  // tolerate duplicate-key errors from singleton rows re-created by running
  // services between our pre-restore TRUNCATE and the COPY (content is equivalent);
  // any other pg_restore error still fails the restore
  await run(resolveBin('pg_restore'), args, {
    tolerate: (text) =>
      /errors ignored on restore/.test(text) &&
      text.split('\n').filter((l) => l.includes('pg_restore: error:')).every((l) => /already exists|duplicate key value violates/.test(l)),
  })
}

function stashUploads(id) {
  try {
    if (!fs.existsSync(FILE_UPLOADS_DIR)) return false
    fs.renameSync(FILE_UPLOADS_DIR, stashDirFor(id))
    return true
  } catch (e) {
    console.error('[dataWipe] failed to stash uploads:', e.message)
    return false
  }
}

function unstashUploads(id) {
  const stash = stashDirFor(id)
  try {
    if (!fs.existsSync(stash)) return false
    if (!fs.existsSync(FILE_UPLOADS_DIR)) {
      fs.renameSync(stash, FILE_UPLOADS_DIR)
      return true
    }
    for (const entry of fs.readdirSync(stash)) {
      fs.cpSync(path.join(stash, entry), path.join(FILE_UPLOADS_DIR, entry), { recursive: true, force: true })
    }
    fs.rmSync(stash, { recursive: true, force: true })
    return true
  } catch (e) {
    console.error('[dataWipe] failed to restore uploads:', e.message)
    return false
  }
}

async function performWipe(userId) {
  const existing = await DataWipe.findOne({ where: { status: 'active' } })
  if (existing) {
    throw new AppError(409, `A data wipe is already pending permanent deletion (${existing.purgeAt.toISOString().slice(0, 10)}). Restore it first or wait for the 15-day window to end.`)
  }
  const tables = await getBusinessTables()
  fs.mkdirSync(DUMP_DIR, { recursive: true })
  const id = require('crypto').randomUUID()
  const dumpPath = path.join(DUMP_DIR, `wipe-${id}.dump`)

  await dumpAll(dumpPath)
  const filesStashed = stashUploads(id)

  try {
    await truncateBusiness(tables)
  } catch (e) {
    if (filesStashed) unstashUploads(id)
    try { fs.rmSync(dumpPath, { force: true }) } catch { /* ignore */ }
    throw e
  }

  const wipedAt = new Date()
  const purgeAt = new Date(wipedAt.getTime() + RETENTION_DAYS * 86400000)
  const row = await DataWipe.create({ id, status: 'active', wipedAt, purgeAt, tableCount: tables.length, dumpPath, filesStashed, createdBy: userId })
  console.log(`[dataWipe] all business data wiped (${tables.length} tables). Restore available until ${purgeAt.toISOString()}`)
  return row
}

async function performRevert() {
  const row = await DataWipe.findOne({ where: { status: 'active' } })
  if (!row) throw new AppError(404, 'No pending data wipe to restore')

  const tables = await getBusinessTables()
  await truncateBusiness(tables)
  await restoreDump(row.dumpPath)
  if (row.filesStashed) unstashUploads(row.id)

  row.status = 'restored'
  await row.save()
  try { fs.rmSync(row.dumpPath, { force: true }) } catch { /* ignore */ }
  console.log(`[dataWipe] wipe ${row.id} restored`)
  return row
}

async function purgeExpiredWipes() {
  const rows = await DataWipe.findAll({ where: { status: 'active' } })
  const now = new Date()
  for (const row of rows) {
    if (row.purgeAt > now) continue
    try { fs.rmSync(row.dumpPath, { force: true }) } catch { /* ignore */ }
    if (row.filesStashed) {
      try { fs.rmSync(stashDirFor(row.id), { recursive: true, force: true }) } catch { /* ignore */ }
    }
    row.status = 'purged'
    await row.save()
    console.log(`[dataWipe] 15-day window expired — backup for ${row.id} permanently deleted`)
  }
}

function serialize(row) {
  if (!row) return null
  const daysLeft = Math.max(0, Math.ceil((row.purgeAt.getTime() - Date.now()) / 86400000))
  return {
    id: row.id,
    status: row.status,
    wipedAt: row.wipedAt,
    purgeAt: row.purgeAt,
    daysLeft,
    tableCount: row.tableCount,
    filesStashed: row.filesStashed,
  }
}

async function getStatus() {
  const row = await DataWipe.findOne({ where: { status: 'active' }, order: [['wipedAt', 'DESC']] })
  return serialize(row)
}

module.exports = {
  RETENTION_DAYS,
  getBusinessTables,
  performWipe,
  performRevert,
  purgeExpiredWipes,
  getStatus,
  serialize,
}
