#!/usr/bin/env node
'use strict'

/**
 * Migration FILE GENERATOR — the equivalent of sequelize-cli's
 * `migration:generate` / `model:generate` for this project.
 *
 * Usage:
 *   npm run migrate:new -- <service> <description> [--table <table>] [--column <col>] [--type <TYPE>]
 *
 * Examples:
 *   # plain skeleton (all recipes commented — pick one yourself)
 *   npm run migrate:new -- material-service add-foo-column
 *
 *   # READY-MADE add-column migration (table + column pre-filled)
 *   npm run migrate:new -- material-service add-foo-column --table parts --column foo
 *   npm run migrate:new -- material-service add-qty  --table parts --column quantity --type INTEGER
 *
 * What it does:
 *   1. creates apps/<service>/migrations/<YYYYMMDDHHMMSS>_<description>.js
 *      (from scripts/migration-template.js, or a pre-filled addColumn file)
 *   2. prints the model file you also need to update
 *   3. you edit model + generated file, then run:  npm run migrate -- <service>
 */

const fs = require('fs')
const path = require('path')

const ROOT = path.join(__dirname, '..')
const SERVICES = [
  'auth-service', 'file-service', 'material-service', 'sales-service',
  'engineering-service', 'production-service', 'maintenance-service',
  'quality-service', 'settings-service', 'training-service', 'notification-service', 'design-service',
]
const VALID_TYPES = ['TEXT', 'STRING', 'STRING(n)', 'INTEGER', 'BIGINT', 'FLOAT', 'DECIMAL', 'BOOLEAN', 'UUID', 'DATE', 'DATEONLY', 'JSONB']

function fail(msg) {
  console.error('✗ ' + msg)
  process.exit(1)
}

function parseArgs(argv) {
  const out = { _: [] }
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]
    if (a === '--table' || a === '--column' || a === '--type') out[a.slice(2)] = argv[++i]
    else out._.push(a)
  }
  return out
}

function findModelForTable(svc, table) {
  const modelsDir = path.join(ROOT, 'apps', svc, 'src', 'models')
  if (!fs.existsSync(modelsDir)) return null
  const stack = [modelsDir]
  while (stack.length) {
    const dir = stack.pop()
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, entry.name)
      if (entry.isDirectory()) { stack.push(p); continue }
      if (!p.endsWith('.js')) continue
      const src = fs.readFileSync(p, 'utf8')
      if (src.includes(`tableName: '${table}'`)) return path.relative(ROOT, p)
    }
  }
  return null
}

function preFilledContent({ svc, table, column, type, ts, description }) {
  const model = findModelForTable(svc, table)
  const modelHint = model
    ? `//   1. MODEL — add this field to ${model}:\n` +
      `//        ${column}: { type: DataTypes.${type}, allowNull: true }\n`
    : `//   1. MODEL — add the field "${column}: { type: DataTypes.${type}, allowNull: true }"\n` +
      `//      to the model in apps/${svc}/src/models/ that maps the table "${table}"\n`
  return `'use strict'

// ─────────────────────────────────────────────────────────────────────────────
// Migration: ${description}
// Created by: npm run migrate:new -- ${svc} ${description} --table ${table} --column ${column}
// Service:    ${svc}
//
// THE ORM FLOW (model + migration → run → column exists):
${modelHint}//
//   2. THIS FILE — already prepared: adds column "${column}" to "${table}".
//      Review it, adjust allowNull/type if needed. Do NOT touch other files.
//
//   3. RUN — apply it (runs exactly once):
//        cd backend && npm run migrate -- ${svc}
//      VERIFY:
//        npm run migrate:status        → this file shows "executed"
//
//   Never edit this file after it has run — add a NEW migration instead.
// ─────────────────────────────────────────────────────────────────────────────

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // Create column "${column}" on table "${table}"
    await queryInterface.addColumn('${table}', '${column}', {
      type: Sequelize.${type},
      allowNull: true,          // set false + defaultValue if the column must be mandatory
    });
  },

  async down(queryInterface, Sequelize) {
    // Exact reverse of up(): remove the column we added
    await queryInterface.removeColumn('${table}', '${column}');
  },
};
`
}

function skeletonContent({ svc, description }) {
  const template = fs.readFileSync(path.join(__dirname, 'migration-template.js'), 'utf8')
  const lines = template.split('\n')
  const boxStart = lines.findIndex((l) => l.startsWith(' * ╔'))
  const boxEnd = lines.findIndex((l) => l.startsWith(' * ╚'))
  if (boxStart === -1 || boxEnd === -1) return template // fallback: untouched template
  // inner width = chars between "║ " and " ║" on any content line
  const sample = lines[boxStart + 1]
  const width = sample.length - ' * ║ '.length - ' ║'.length
  const inner = [
    `GENERATED MIGRATION: ${description}`,
    `Service: ${svc}`,
    ``,
    `Uncomment ONE recipe below, edit table/column names, then run:`,
    `cd backend && npm run migrate -- ${svc}`,
  ]
  const content = inner.map((l) => ` * ║ ${l.padEnd(width)} ║`)
  return [...lines.slice(0, boxStart + 1), ...content, ...lines.slice(boxEnd)].join('\n')
}

function main() {
  const args = parseArgs(process.argv.slice(2))
  const [svc, description] = args._

  if (!svc || !description) {
    fail(
      'Usage: npm run migrate:new -- <service> <description> [--table <t>] [--column <c>] [--type <TYPE>]\n' +
      '  services: ' + SERVICES.join(', ')
    )
  }
  if (!SERVICES.includes(svc)) fail(`Unknown service "${svc}". Known: ${SERVICES.join(', ')}`)
  if (!/^[a-z0-9][a-z0-9-]*$/.test(description)) fail('description must be lowercase-kebab: e.g. add-foo-column')

  const hasTable = !!args.table
  const hasColumn = !!args.column
  if (hasTable !== hasColumn) fail('--table and --column must be given together')
  if (args.type && !VALID_TYPES.some((t) => t.split('(')[0] === args.type.split('(')[0])) {
    fail(`--type must be one of: ${VALID_TYPES.join(', ')} (got "${args.type}")`)
  }

  const ts = new Date()
    .toISOString().slice(0, 19).replace(/[-:T]/g, '') // YYYYMMDDHHMMSS (UTC)
  const filename = `${ts}_${description}.js`
  const dest = path.join(ROOT, 'apps', svc, 'migrations', filename)

  if (fs.existsSync(dest)) fail(`File already exists: ${dest}`)

  let content
  if (hasTable) {
    content = preFilledContent({
      svc, table: args.table, column: args.column,
      type: args.type || 'TEXT', ts, description,
    })
  } else {
    content = skeletonContent({ svc, description })
  }

  fs.mkdirSync(path.dirname(dest), { recursive: true })
  fs.writeFileSync(dest, content)

  console.log('✓ Created: apps/' + svc + '/migrations/' + filename)
  console.log('')
  if (hasTable) {
    console.log('Next steps:')
    console.log(`  1. Open the file — the addColumn migration is already written for you`)
    if (findModelForTable(svc, args.table)) {
      console.log(`  2. Add the matching field to the model (see hint inside the file)`)
    } else {
      console.log(`  2. Add the matching field to your model (${args.column}: { type: DataTypes.${(args.type || 'TEXT').split('(')[0]}, allowNull: true })`)
    }
    console.log(`  3. Apply:   cd backend && npm run migrate -- ${svc}`)
    console.log(`  4. Verify:  npm run migrate:status`)
  } else {
    console.log('Next steps:')
    console.log(`  1. Open the file and uncomment ONE recipe (RECIPE 1 = add column)`)
    console.log(`  2. Update the model to match`)
    console.log(`  3. Apply:   cd backend && npm run migrate -- ${svc}`)
    console.log(`  4. Verify:  npm run migrate:status`)
  }
}

main()
