'use strict'

const path = require('path')
const fs = require('fs')
const { Umzug, SequelizeStorage } = require('umzug')

/**
 * Shared migration runner for all database services.
 *
 * - Each service owns its own migrations folder: apps/<service>/migrations/*.js
 * - Each service tracks executed migrations in its own table
 *   migrations_meta_<service> (shared DB, no collisions between services).
 * - Files follow the standard sequelize-cli format, so they also work with
 *   sequelize-cli or by copy-pasting from the official docs:
 *   async up(queryInterface, Sequelize) / async down(queryInterface, Sequelize)
 * - Generated create_<table> files carry an existence guard: on the
 *   pre-migration production DB they no-op and are recorded as executed.
 * - Kill switch: MIGRATIONS_ENABLED=false skips the runner entirely (emergency
 *   escape hatch; sync({ alter: true }) still runs after it).
 *
 * Migration module shape (CommonJS, filename must end in .js):
 *   module.exports = {
 *     async up(queryInterface, Sequelize) { ... },
 *     async down(queryInterface, Sequelize) { ... },
 *   }
 */

function makeLogger(service) {
  const tag = `[migrations:${service}]`
  return {
    info: (m) => console.log(tag, m && m.message !== undefined ? m.message : m),
    warn: (m) => console.warn(tag, m && m.message !== undefined ? m.message : m),
    error: (m) => console.error(tag, m && m.message !== undefined ? m.message : m),
  }
}

function createServiceMigrator(sequelize, service, dir) {
  const context = {
    queryInterface: sequelize.getQueryInterface(),
    Sequelize: sequelize.constructor,
  }
  return new Umzug({
    migrations: {
      glob: path.join(path.resolve(dir), '*.js'),
      // Umzug calls resolve() synchronously and spreads the result —
      // adapt the standard sequelize-cli signature (up(queryInterface, Sequelize)).
      resolve: ({ name, path: migrationPath }) => {
        const migration = require(migrationPath)
        if (typeof migration.up !== 'function') {
          throw new Error(`${name} must export up(queryInterface, Sequelize)`)
        }
        return {
          name,
          path: migrationPath,
          up: ({ context: ctx }) => migration.up(ctx.queryInterface, ctx.Sequelize),
          down: ({ context: ctx }) =>
            typeof migration.down === 'function'
              ? migration.down(ctx.queryInterface, ctx.Sequelize)
              : undefined,
        }
      },
    },
    context,
    storage: new SequelizeStorage({
      sequelize,
      tableName: `migrations_meta_${service.replace(/-/g, '_')}`,
    }),
    logger: makeLogger(service),
  })
}

/**
 * Apply all pending migrations for a service. Safe to call on every boot:
 * no-ops when everything is already executed.
 * Returns { applied: string[] } (empty when disabled or nothing pending).
 */
async function runServiceMigrations(sequelize, service, dir) {
  if (process.env.MIGRATIONS_ENABLED === 'false') {
    console.log(`[migrations:${service}] disabled via MIGRATIONS_ENABLED=false`)
    return { applied: [], disabled: true }
  }
  if (!dir || !fs.existsSync(dir)) return { applied: [] }
  const umzug = createServiceMigrator(sequelize, service, dir)
  const pending = await umzug.pending()
  if (pending.length === 0) return { applied: [] }
  console.log(
    `[migrations:${service}] applying ${pending.length} pending: ${pending.map((m) => m.name).join(', ')}`
  )
  await umzug.up()
  return { applied: pending.map((m) => m.name) }
}

/** List executed and pending migration names for a service. */
async function serviceMigrationStatus(sequelize, service, dir) {
  const umzug = createServiceMigrator(sequelize, service, dir)
  // NOTE: sequential on purpose — running these concurrently makes two
  // CREATE TABLE IF NOT EXISTS race each other in Postgres (pg_type unique
  // index → 23505 "duplicate key" on first-time meta-table creation).
  const executed = await umzug.executed()
  const pending = await umzug.pending()
  return {
    executed: executed.map((m) => m.name),
    pending: pending.map((m) => m.name),
  }
}

/** Revert the most recently applied migration via its down(). */
async function revertServiceMigration(sequelize, service, dir) {
  if (process.env.MIGRATIONS_ENABLED === 'false') return { reverted: null, disabled: true }
  const umzug = createServiceMigrator(sequelize, service, dir)
  const done = await umzug.executed()
  if (done.length === 0) return { reverted: null }
  const last = done[done.length - 1]
  await umzug.down({ name: last.name })
  return { reverted: last.name }
}

/**
 * Adopt existing migrations without executing them (records them as applied).
 * Only for one-time baselining of a pre-migrations database. Idempotent.
 */
async function baselineServiceMigrations(sequelize, service, dir) {
  if (!dir || !fs.existsSync(dir)) return { baselined: [] }
  const umzug = createServiceMigrator(sequelize, service, dir)
  const pending = await umzug.pending()
  for (const m of pending) {
    await umzug.storage.logMigration(m.name)
  }
  return { baselined: pending.map((m) => m.name) }
}

module.exports = {
  createServiceMigrator,
  runServiceMigrations,
  serviceMigrationStatus,
  revertServiceMigration,
  baselineServiceMigrations,
}
