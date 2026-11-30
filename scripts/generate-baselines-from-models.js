'use strict'

/**
 * generate-baselines-from-models.js
 *
 * Generates ONE standard sequelize-cli migration file per table, directly
 * from the service's Sequelize models (models are the source of truth).
 *
 *   npm run migrate:baseline                # regenerate for ALL services
 *   npm run migrate:baseline -- file-service  # regenerate for one service
 *
 * Output (apps/<service>/migrations/<ts>_create_<table>.js):
 *
 *   module.exports = {
 *     async up(queryInterface, Sequelize) {
 *       await queryInterface.createTable('<table>', { ... })
 *     },
 *     async down(queryInterface, Sequelize) {
 *       await queryInterface.dropTable('<table>')
 *     },
 *   }
 *
 * Files are written in foreign-key dependency order (parents get earlier
 * timestamps). Each up() starts with an existence guard so the files are
 * safe to run once against the existing production database (they no-op
 * there and are simply recorded as executed).
 *
 * Only files this script generated are ever (re)written — identified by the
 * GENERATED FROM MODELS marker. Hand-written migrations are never touched.
 */

const fs = require('fs')
const path = require('path')

const ROOT = path.join(__dirname, '..')
const MARKER = 'GENERATED FROM MODELS'

const SERVICES = [
  'auth-service',
  'file-service',
  'material-service',
  'sales-service',
  'engineering-service',
  'production-service',
  'maintenance-service',
  'quality-service',
  'settings-service',
  'training-service',
  'notification-service',
  'design-service',
]

/**
 * Tables that live outside models/index.js.
 * - security_audit is defined in src/utils/audit.js and syncs itself on load,
 *   so that file must NOT be required here (it would run DDL against the live DB).
 *   Definition kept in sync manually with apps/auth-service/src/utils/audit.js.
 */
const EXTRA_TABLES = {
  'auth-service': [
    {
      tableName: 'security_audit',
      columns: {
        id: { type: 'Sequelize.UUID', allowNull: false, defaultValue: 'Sequelize.UUIDV4', primaryKey: true },
        event_type: { type: 'Sequelize.STRING(50)', allowNull: false },
        user_id: { type: 'Sequelize.UUID' },
        ip: { type: 'Sequelize.STRING(45)' },
        details: { type: 'Sequelize.JSONB' },
        severity: { type: 'Sequelize.STRING(20)', defaultValue: 'INFO' },
        created_at: { type: 'Sequelize.DATE', allowNull: false },
      },
    },
  ],
}

/**
 * Composite uniques on belongsToMany through-tables. sequelize's sync adds
 * these; declare them here with the exact column order PostgreSQL uses in
 * live (constraint name = <table>_<cols>_key) so fresh DBs match 1:1.
 * Any BTM through-table NOT listed here is still emitted automatically with
 * (foreignKey, otherKey) order of the first association found.
 */
const BTM_UNIQUE_COLS = {
  role_permissions: ['role_id', 'permission_id'],
  user_permissions: ['user_id', 'permission_id'],
}

// ---------------------------------------------------------------- DataTypes

function typeToCode(t) {
  const opts = t.options || {}
  switch (t.key) {
    case 'ENUM':
      return `Sequelize.ENUM(${(t.values || []).map((v) => JSON.stringify(v)).join(', ')})`
    case 'STRING':
      return opts.length ? `Sequelize.STRING(${opts.length})` : 'Sequelize.STRING'
    case 'CHAR':
      return opts.length ? `Sequelize.CHAR(${opts.length})` : 'Sequelize.CHAR'
    case 'DECIMAL':
      return opts.precision != null
        ? `Sequelize.DECIMAL(${opts.precision}, ${opts.scale})`
        : 'Sequelize.DECIMAL'
    case 'BLOB':
      return opts.subType ? `Sequelize.BLOB(${JSON.stringify(opts.subType)})` : 'Sequelize.BLOB'
    case 'ARRAY':
      return `Sequelize.ARRAY(${typeToCode(t.type)})`
    case 'TEXT':
      return opts.length && typeof opts.length === 'string'
        ? `Sequelize.TEXT(${JSON.stringify(opts.length)})`
        : 'Sequelize.TEXT'
    default:
      return `Sequelize.${t.key}`
  }
}

function defaultValueToCode(v) {
  if (v === undefined) return null
  if (v === null) return 'null'
  if (typeof v === 'string' && v.startsWith('Sequelize.')) return v // pre-rendered code (EXTRA_TABLES)
  if (typeof v === 'object' && typeof v.key === 'string') {
    // DataTypes constants, e.g. UUIDV4 / NOW
    return `Sequelize.${v.key}`
  }
  if (typeof v === 'function') return null // raw SQL default → leave to sync
  return JSON.stringify(v)
}

function columnCode(name, a) {
  const typeCode = typeof a.type === 'string' ? a.type : typeToCode(a.type)
  const parts = [`type: ${typeCode}`]
  if (a.primaryKey) parts.push('allowNull: false', 'primaryKey: true')
  else if (a.allowNull === false) parts.push('allowNull: false')
  if (a.autoIncrement) parts.push('autoIncrement: true')
  if (a.unique) parts.push(typeof a.unique === 'string' ? `unique: ${JSON.stringify(a.unique)}` : 'unique: true')
  const def = defaultValueToCode(a.defaultValue)
  if (def !== null) parts.push(`defaultValue: ${def}`)
  if (a.references && a.references.model) {
    parts.push(
      `references: { model: ${JSON.stringify(a.references.model)}, key: ${JSON.stringify(a.references.key || 'id')} }`
    )
    if (a.onDelete) parts.push(`onDelete: ${JSON.stringify(a.onDelete)}`)
    if (a.onUpdate) parts.push(`onUpdate: ${JSON.stringify(a.onUpdate)}`)
  }
  if (a.comment) parts.push(`comment: ${JSON.stringify(a.comment)}`)
  if (parts.length === 1) return `${name}: { ${parts[0]} }`
  return `${name}: {\n${parts.map((p) => `        ${p}`).join(',\n')},\n      }`
}

// ---------------------------------------------------------------- collection

function loadServiceTables(service) {
  const modelsDir = path.join(ROOT, 'apps', service, 'src', 'models')
  require(path.join(modelsDir, 'index.js'))
  // load every model file individually (NCR.js-style models are not in index.js)
  for (const f of fs.readdirSync(modelsDir)) {
    if (f !== 'index.js' && f.endsWith('.js')) require(path.join(modelsDir, f))
  }

  // Singleton connection shared by all model files of this service:
  const idx = require(path.join(modelsDir, 'index.js'))
  const sequelize = idx.sequelize || idx.default

  const tables = []
  for (const model of Object.values(sequelize.models)) {
    const tableName = typeof model.getTableName() === 'string' ? model.getTableName() : model.getTableName().tableName
    const columns = {}
    for (const [attrName, a] of Object.entries(model.rawAttributes)) {
      if (!a.type || a.type.key === 'VIRTUAL') continue // computed, not a real column
      const colName = a.field || attrName
      columns[colName] = a
    }
    tables.push({ tableName, columns, indexes: model.options.indexes || [], source: `apps/${service}/src/models/` })
  }

  for (const extra of EXTRA_TABLES[service] || []) {
    if (tables.some((t) => t.tableName === extra.tableName)) continue
    tables.push({ tableName: extra.tableName, columns: extra.columns, indexes: [], source: 'static (see script header)' })
  }

  // belongsToMany through-table composite uniques (unique rows per pair)
  const btmSeen = new Set()
  for (const model of Object.values(sequelize.models)) {
    for (const a of Object.values(model.associations || {})) {
      if (a.associationType !== 'BelongsToMany') continue
      const throughModel = typeof a.through.model === 'string' ? null : a.through.model
      const throughTable = throughModel
        ? typeof throughModel.getTableName() === 'string'
          ? throughModel.getTableName()
          : throughModel.getTableName().tableName
        : a.through.model
      if (btmSeen.has(throughTable)) continue
      btmSeen.add(throughTable)
      const fieldOf = (attr) => (throughModel && throughModel.rawAttributes[attr] && throughModel.rawAttributes[attr].field) || attr
      const cols = BTM_UNIQUE_COLS[throughTable] || [fieldOf(a.foreignKey), fieldOf(a.otherKey)]
      const t = tables.find((x) => x.tableName === throughTable)
      if (t) t.btmUnique = cols
    }
  }

  return tables
}

/** Kahn topological sort: parents (referenced tables) must come first. */
function sortByDependencies(tables) {
  const byName = new Map(tables.map((t) => [t.tableName, t]))
  const indegree = new Map(tables.map((t) => [t.tableName, 0]))
  const children = new Map(tables.map((t) => [t.tableName, []]))

  for (const t of tables) {
    for (const a of Object.values(t.columns)) {
      const ref = a.references && typeof a.references.model === 'string' ? a.references.model : null
      if (ref && byName.has(ref) && ref !== t.tableName) {
        indegree.set(t.tableName, indegree.get(t.tableName) + 1)
        children.get(ref).push(t.tableName)
      }
    }
  }

  const queue = tables.filter((t) => indegree.get(t.tableName) === 0).map((t) => t.tableName)
  const out = []
  while (queue.length) {
    const name = queue.shift()
    const t = byName.get(name)
    if (!t) continue
    out.push(t)
    for (const child of children.get(name) || []) {
      indegree.set(child, indegree.get(child) - 1)
      if (indegree.get(child) === 0) queue.push(child)
    }
  }
  if (out.length !== tables.length) {
    const leftover = tables.filter((t) => !out.includes(t)).map((t) => t.tableName)
    throw new Error(`circular table references involving: ${leftover.join(', ')}`)
  }
  return out
}

// ---------------------------------------------------------------- file output

function timestampFor(index) {
  const base = Date.UTC(2026, 9, 9, 0, 1, 0) // 2026-10-09 00:01:00 UTC, +1 min per table
  const d = new Date(base + index * 60000)
  const p = (n) => String(n).padStart(2, '0')
  return `${d.getUTCFullYear()}${p(d.getUTCMonth() + 1)}${p(d.getUTCDate())}${p(d.getUTCHours())}${p(d.getUTCMinutes())}${p(d.getUTCSeconds())}`
}

function renderMigration(table, service) {
  const colNames = Object.keys(table.columns)
  const guardSql = `SELECT to_regclass('public.${table.tableName}') AS t`
  const cols = colNames.map((n) => `      ${columnCode(n, table.columns[n])}`).join(',\n')

  // Model-declared indexes (unique indexes may be FK targets → must follow createTable)
  const indexCalls = (table.indexes || [])
    .filter((idx) => Array.isArray(idx.fields) && idx.fields.length)
    .map((idx) => {
      const opts = []
      if (idx.name) opts.push(`name: ${JSON.stringify(idx.name)}`)
      if (idx.unique) opts.push('unique: true')
      const fields = idx.fields
        .map((f) => (typeof f === 'string' ? JSON.stringify(f) : JSON.stringify(f.attribute || f.name)))
        .join(', ')
      return `    await queryInterface.addIndex('${table.tableName}', [${fields}]${opts.length ? `, { ${opts.join(', ')} }` : ''});`
    })
    .join('\n')

  const extras = [indexCalls, table.btmUnique
    ? `    await queryInterface.addConstraint('${table.tableName}', { type: 'unique', fields: [${table.btmUnique.map((c) => JSON.stringify(c)).join(', ')}], name: '${table.tableName}_${table.btmUnique.join('_')}_key' });`
    : ''].filter(Boolean)
  const afterTable = extras.length ? `\n\n${extras.join('\n\n')}` : ''

  return `'use strict'

// ${MARKER} — apps/${service}/migrations/${table.tableName}
// Source of truth: the model (see script header). Do not edit by hand.
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // Pre-existing database (adopted): table already there → record and stop
    const rows = await queryInterface.sequelize.query(
      "${guardSql}",
      { type: 'SELECT' }
    );
    if (rows[0].t) return;

    await queryInterface.createTable('${table.tableName}', {
${cols}
    });${afterTable}
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.dropTable('${table.tableName}');
  },
};
`
}

function removeOwnFiles(migrationsDir) {
  if (!fs.existsSync(migrationsDir)) return []
  const removed = []
  for (const f of fs.readdirSync(migrationsDir)) {
    if (!f.endsWith('.js') && !f.endsWith('.sql')) continue
    const full = path.join(migrationsDir, f)
    const head = fs.readFileSync(full, 'utf8').slice(0, 6000)
    const owned =
      head.includes(MARKER) ||
      head.includes('AUTO-GENERATED BASELINE') ||
      f.endsWith('_baseline.sql')
    if (owned) {
      fs.unlinkSync(full)
      removed.push(f)
    }
  }
  return removed
}

// ---------------------------------------------------------------- main

function generateForService(service) {
  const tables = sortByDependencies(loadServiceTables(service))
  const migrationsDir = path.join(ROOT, 'apps', service, 'migrations')
  const removed = removeOwnFiles(migrationsDir)

  const written = []
  tables.forEach((table, i) => {
    const file = `${timestampFor(i)}_create_${table.tableName}.js`
    fs.writeFileSync(path.join(migrationsDir, file), renderMigration(table, service))
    written.push(file)
  })

  console.log(
    `[${service}] ${tables.length} tables → ${written.length} files` +
      (removed.length ? ` (replaced: ${removed.join(', ')})` : '')
  )
  return { service, tables: tables.length, written, removed }
}

function main() {
  const args = process.argv.slice(2).filter((a) => !a.startsWith('-'))
  const targets = args.length === 0 || args[0] === 'all' ? SERVICES : args

  for (const s of targets) {
    if (!SERVICES.includes(s)) {
      console.error(`unknown service: ${s} (expected one of: ${SERVICES.join(', ')})`)
      process.exitCode = 1
      continue
    }
    generateForService(s)
  }
  console.log('done. Next: npm run migrate:status   (then npm run migrate to record/apply)')
}

main()
