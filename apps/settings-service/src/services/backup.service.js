'use strict'

const { execFile } = require('child_process')
const fs = require('fs')
const path = require('path')
const { AppError } = require('@aerospace/shared-utils')
const { Backup, BackupConfig, sequelize } = require('../models')
const { config } = require('../config')

const BACKUP_DIR = path.resolve(__dirname, '../../backups')
const FILE_UPLOADS_DIR = path.resolve(__dirname, '../../../file-service/uploads')
const AUTH_UPLOADS_DIR = path.resolve(__dirname, '../../../auth-service/uploads')
const BIN_DIRS = ['/usr/bin', '/usr/local/bin', '/opt/homebrew/bin', '/usr/lib/postgresql/16/bin', '/usr/lib/postgresql/15/bin', '/usr/lib/postgresql/14/bin']

// keep only the newest RETAIN_COUNT completed archives. Old ones are pruned
// BEFORE creating a new archive so peak disk usage never exceeds that many
// backups at once (disk on this host runs ~96% full).
const RETAIN_COUNT = 3
const MIN_FREE_BYTES = 300 * 1024 * 1024

function resolveBin(name) {
  for (const dir of BIN_DIRS) {
    const p = path.join(dir, name)
    if (fs.existsSync(p)) return p
  }
  return name
}

function run(cmd, args) {
  return new Promise((resolve, reject) => {
    execFile(cmd, args, {
      env: { ...process.env, PGPASSWORD: config.db.password },
      maxBuffer: 1024 * 1024 * 512,
    }, (err, _stdout, stderr) => {
      if (!err) return resolve()
      const text = (stderr || err.message || '').trim()
      reject(new AppError(500, `${path.basename(cmd)} failed: ${text.split('\n').slice(-3).join(' ')}`))
    })
  })
}

function freeBytes() {
  try {
    const s = fs.statfsSync ? fs.statfsSync('/') : null
    return s ? s.bavail * s.bsize : Infinity
  } catch {
    return Infinity
  }
}

async function getDbDump(stagingDir) {
  const dumpPath = path.join(stagingDir, 'database.dump')
  await run(resolveBin('pg_dump'), [
    '-h', config.db.host, '-p', String(config.db.port), '-U', config.db.user,
    '-d', config.db.name, '-Fc', '-f', dumpPath,
  ])
  return dumpPath
}

function linkDir(target, linkPath) {
  if (!fs.existsSync(target)) return false
  fs.symlinkSync(target, linkPath)
  return true
}

async function createBackup(type, userId) {
  if (createBackup.running) throw new AppError(409, 'A backup is already in progress')
  createBackup.running = true
  const started = Date.now()
  let row = null
  try {
    fs.mkdirSync(BACKUP_DIR, { recursive: true })
    await pruneOldBackups(RETAIN_COUNT - 1)

    if (freeBytes() < MIN_FREE_BYTES) {
      throw new AppError(507, 'Not enough free disk space for a backup (need at least 300 MB free). Delete old backups first.')
    }

    const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19)
    const fileName = `backup-${type}-${stamp}.tar.gz`
    const archivePath = path.join(BACKUP_DIR, fileName)
    const stagingDir = path.join(BACKUP_DIR, `.staging-${stamp}`)
    fs.mkdirSync(stagingDir, { recursive: true })

    row = await Backup.create({ type, status: 'running', filePath: archivePath, sizeBytes: 0, createdBy: userId || null })

    try {
      await getDbDump(stagingDir)
      linkDir(FILE_UPLOADS_DIR, path.join(stagingDir, 'file-uploads'))
      linkDir(AUTH_UPLOADS_DIR, path.join(stagingDir, 'auth-uploads'))
      // -h dereferences the symlinked upload dirs so the archive contains the
      // real files, not the links
      await run(resolveBin('tar'), ['-czf', archivePath, '-h', '-C', stagingDir, '.'])
    } finally {
      fs.rmSync(stagingDir, { recursive: true, force: true })
    }

    const sizeBytes = fs.statSync(archivePath).size
    await row.update({ status: 'completed', sizeBytes })

    let emailed = false
    let emailError = null
    try {
      emailed = await emailBackupIfEnabled(row, fileName, archivePath)
    } catch (e) {
      emailError = e.message
    }
    await row.update({ emailed, emailError })

    console.log(`[backup] ${type} backup completed in ${((Date.now() - started) / 1000).toFixed(1)}s (${(sizeBytes / 1048576).toFixed(1)} MB)`)
    return row
  } catch (e) {
    if (row) {
      await row.update({ status: 'failed', error: e.message }).catch(() => {})
    }
    if (row?.filePath) {
      try { fs.rmSync(row.filePath, { force: true }) } catch { /* ignore */ }
    }
    console.error('[backup] failed:', e.message)
    throw e
  } finally {
    createBackup.running = false
  }
}

async function pruneOldBackups(retain) {
  const rows = await Backup.findAll({
    where: { status: 'completed' },
    order: [['createdAt', 'DESC']],
    offset: 0,
    limit: 1000,
  })
  const excess = rows.slice(Math.max(0, retain))
  for (const row of excess) {
    try { fs.rmSync(row.filePath, { force: true }) } catch { /* ignore */ }
    await row.update({ status: 'pruned' }).catch(() => {})
    console.log(`[backup] pruned old backup ${path.basename(row.filePath)}`)
  }
}

async function getActiveSmtp() {
  const [rows] = await sequelize.query(
    'SELECT "smtp_host", "smtp_port", "smtp_user", "smtp_pass", "from_name", "from_email", "use_tls" FROM email_configs WHERE is_active = true AND "deletedAt" IS NULL ORDER BY "createdAt" DESC LIMIT 1'
  )
  return rows[0] || null
}

async function emailBackupIfEnabled(row, fileName, archivePath) {
  const cfg = await getConfig()
  if (!cfg || !cfg.emailEnabled || !cfg.emailTo) return false
  const smtp = await getActiveSmtp()
  if (!smtp) return false

  const nodemailer = require('nodemailer')
  const transporter = nodemailer.createTransport({
    host: smtp.smtp_host,
    port: smtp.smtp_port,
    secure: smtp.smtp_port === 465,
    auth: { user: smtp.smtp_user, pass: smtp.smtp_pass },
    tls: { rejectUnauthorized: false },
    connectionTimeout: 15000,
  })
  await transporter.sendMail({
    from: `"${smtp.from_name}" <${smtp.from_email}>`,
    to: cfg.emailTo,
    subject: `Aerospace ERP Backup — ${new Date(row.createdAt).toISOString().slice(0, 10)}`,
    text: `Automatic ${row.type} backup of the Aerospace ERP database and uploaded files.\n\nCreated: ${row.createdAt.toISOString()}\nSize: ${(row.sizeBytes / 1048576).toFixed(1)} MB\n\nThe archive is attached (contains database.dump + uploaded files).`,
    attachments: [{ filename: fileName, path: archivePath }],
  })
  return true
}

async function getConfig() {
  const id = '00000000-0000-0000-0000-000000000000'
  const [row] = await BackupConfig.findOrCreate({ where: { id }, defaults: { id } })
  return row
}

function serializeConfig(row) {
  if (!row) return null
  return {
    enabled: row.enabled,
    frequency: row.frequency,
    emailEnabled: row.emailEnabled,
    emailTo: row.emailTo,
    lastRunAt: row.lastRunAt,
    nextRunAt: row.nextRunAt,
  }
}

function nextRunFrom(base, frequency) {
  const d = new Date(base)
  d.setMonth(d.getMonth() + (frequency === 'quarterly' ? 3 : 1))
  return d
}

async function updateConfig(patch, userId) {
  const cfg = await getConfig()
  const frequencyChanged = patch.frequency && patch.frequency !== cfg.frequency
  const wasEnabled = cfg.enabled

  if (patch.frequency !== undefined) {
    if (!['monthly', 'quarterly'].includes(patch.frequency)) throw new AppError(400, 'Frequency must be monthly or quarterly')
    cfg.frequency = patch.frequency
  }
  if (patch.emailTo !== undefined) cfg.emailTo = patch.emailTo || null
  if (patch.emailEnabled !== undefined) cfg.emailEnabled = !!patch.emailEnabled
  if (patch.enabled !== undefined) cfg.enabled = !!patch.enabled

  if (cfg.enabled && (!cfg.nextRunAt || frequencyChanged || (!wasEnabled && patch.enabled === true))) {
    cfg.nextRunAt = nextRunFrom(new Date(), cfg.frequency)
  }
  if (!cfg.enabled) cfg.nextRunAt = null

  await cfg.save()
  console.log(`[backup] config updated by ${userId || 'unknown'}: enabled=${cfg.enabled} frequency=${cfg.frequency} email=${cfg.emailEnabled ? cfg.emailTo : 'off'} next=${cfg.nextRunAt ? cfg.nextRunAt.toISOString() : '-'}`)
  return cfg
}

async function runDueBackup() {
  const cfg = await getConfig()
  if (!cfg.enabled || !cfg.nextRunAt || cfg.nextRunAt > new Date()) return null
  const row = await createBackup('scheduled', null)
  cfg.lastRunAt = new Date()
  cfg.nextRunAt = nextRunFrom(new Date(), cfg.frequency)
  await cfg.save()
  return row
}

async function listBackups() {
  return Backup.findAll({ order: [['createdAt', 'DESC']], limit: 50 })
}

function serialize(row) {
  if (!row) return null
  return {
    id: row.id,
    type: row.type,
    status: row.status,
    sizeBytes: Number(row.sizeBytes) || 0,
    emailed: row.emailed,
    emailError: row.emailError,
    error: row.error,
    fileName: path.basename(row.filePath || ''),
    createdAt: row.createdAt,
  }
}

module.exports = {
  createBackup,
  getConfig,
  updateConfig,
  runDueBackup,
  listBackups,
  serializeConfig,
  serialize,
  RETAIN_COUNT,
}
