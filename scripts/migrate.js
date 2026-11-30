#!/usr/bin/env node
'use strict'

/**
 * Standalone migration CLI for all services (shared DB, per-service meta tables).
 *
 * Usage:
 *   npm run migrate                       # apply pending migrations for ALL services
 *   npm run migrate -- material-service   # one service
 *   npm run migrate -- all status         # list executed/pending per service
 *   npm run migrate -- all down           # revert last migration of each service
 *   npm run migrate -- all baseline       # mark pending as executed WITHOUT running
 *                                         # (one-time adoption of a pre-migration DB)
 *
 * Env:
 *   MIGRATIONS_ENABLED=false              # emergency kill switch (also skips boot-time runs)
 *   DB_NAME=<other-db>                    # target another database (e.g. rehearsal)
 */

const path = require('path')

const SERVICES = [
  'auth-service', 'file-service', 'material-service', 'sales-service',
  'engineering-service', 'production-service', 'maintenance-service',
  'quality-service', 'settings-service', 'training-service', 'notification-service', 'design-service',
]

async function main() {
  const target = process.argv[2] || 'all'
  const cmd = process.argv[3] || 'up'
  const list = target === 'all' ? SERVICES : [target]
  if (target !== 'all' && !SERVICES.includes(target)) {
    console.error(`Unknown service "${target}". Known: ${SERVICES.join(', ')}`)
    process.exit(1)
  }

  const {
    runServiceMigrations, serviceMigrationStatus, revertServiceMigration, baselineServiceMigrations,
  } = require('@aerospace/shared-utils')

  let failed = false
  for (const svc of list) {
    const sequelize = require(path.join(__dirname, '..', 'apps', svc, 'src', 'config', 'database'))
    const dir = path.join(__dirname, '..', 'apps', svc, 'migrations')
    try {
      if (cmd === 'up') {
        const res = await runServiceMigrations(sequelize, svc, dir)
        console.log(`✓ ${svc}: ${res.applied.length} migration(s) applied${res.disabled ? ' (disabled)' : ''}`)
      } else if (cmd === 'status') {
        const s = await serviceMigrationStatus(sequelize, svc, dir)
        console.log(`\n${svc}`)
        console.log(`  executed (${s.executed.length}): ${s.executed.join(', ') || '-'}`)
        console.log(`  pending  (${s.pending.length}): ${s.pending.join(', ') || '-'}`)
      } else if (cmd === 'down') {
        const res = await revertServiceMigration(sequelize, svc, dir)
        console.log(`✓ ${svc}: reverted ${res.reverted || '(nothing to revert)'}`)
      } else if (cmd === 'baseline') {
        const res = await baselineServiceMigrations(sequelize, svc, dir)
        console.log(`✓ ${svc}: ${res.baselined.length} migration(s) marked as executed (no SQL run)`)
      } else {
        console.error(`Unknown command "${cmd}". Use: up | status | down | baseline`)
        process.exit(1)
      }
    } catch (e) {
      failed = true
      console.error(`✗ ${svc}: ${e.message}`)
    } finally {
      await sequelize.close().catch(() => {})
    }
  }
  process.exit(failed ? 1 : 0)
}

main().catch((e) => { console.error(e); process.exit(1) })
