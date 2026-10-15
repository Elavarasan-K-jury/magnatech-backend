# Aerospace ERP — Backend Agent Rules

## CRITICAL: Sequelize Sync / DB Schema

**ALL services MUST use `sequelize.sync({ alter: true })`** — NEVER use `alter: process.env.NODE_ENV !== 'production'`.

Migrations (see below) run first and are the source of truth for intentional
schema changes; `sync({ alter: true })` then runs after them to catch drift.
Do not remove or reorder the sync call.

```js
// CORRECT — always alter
await sequelize.sync({ alter: true })

// WRONG — will skip alter in production
await sequelize.sync({ alter: process.env.NODE_ENV !== 'production' })
```

Every service server.js follows this pattern (migrations run between connect and sync):
```
backend/apps/{service}/src/server.js
```

When deploying on the server, just run:
```bash
cd ~/AERO/backend && pm2 restart all
```

## Database Migrations (standard sequelize-cli format)

Every schema change ships WITH a migration file. Boot order per service:
connect → **run pending migrations** → `sync({ alter: true })`.

- Migration folders: `backend/apps/<service>/migrations/*.js` (only `.js` is discovered)
- **Standard signature** — `async up(queryInterface, Sequelize)` /
  `async down(queryInterface, Sequelize)` + `queryInterface.createTable`, exactly
  like the official Sequelize/sequelize-cli docs (https://sequelize.org/docs/v6/other-topics/migrations/)
- **One `create_<table>.js` per table**, mirroring the `models/` folder (110 files
  across 11 services) — generated from the models by `npm run migrate:baseline`,
  in FK dependency order, each with a `to_regclass` existence guard (existing
  production DB → no-op; fresh DB → full schema). Header says
  `GENERATED FROM MODELS` — **never edit these files**; model changed a table?
  update the model, run `npm run migrate:baseline -- <service>`, commit both
- Plus extra one-time files (`20261009010000_add_performance_indexes.js`,
  `20261009010001_add_uq_mr_component.js`) — these are NOT generator-managed
- State table per service: `migrations_meta_<service>` (shared DB → no collisions)
- File naming: `YYYYMMDDHHMMSS_<description>.js` — append-only, never edit an applied migration
- **To add a column/feature: generate a NEW migration file**
  (sequelize-cli `migration:generate` equivalent):
  `npm run migrate:new -- <service> <description> --table <table> --column <col>` →
  creates a ready-made `addColumn` migration (or omit `--table/--column` for a commented
  skeleton — template: `backend/scripts/migration-template.js`). Then update the model,
  run `npm run migrate -- <service>`, commit both files together
- `up` must be idempotent-safe to run once; `down` must reverse it
- CLI:
  - **all services**: `npm run migrate`
  - **one particular service**: `npm run migrate -- <service>`
  - status: `npm run migrate:status`
  - regenerate `create_*` files from models: `npm run migrate:baseline [-- <service>]`
  - revert last / adopt a pre-migration DB: `npm run migrate -- all down|baseline`
- Kill switch: `MIGRATIONS_ENABLED=false` skips the runner (sync still runs)
- Full docs: `hosting.md` → section 15

```js
// Example: backend/apps/material-service/migrations/20261010120000_add-foo-column.js
// (standard sequelize-cli signature — same API as the official docs)
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn('parts', 'foo', {
      type: Sequelize.TEXT,            // must match the model field exactly
      allowNull: true,
    })
  },
  async down(queryInterface, Sequelize) {
    await queryInterface.removeColumn('parts', 'foo')
  },
}
```

## Port Assignments

| Service | Port |
|---------|------|
| Gateway | 4000 |
| Auth | 4001 |
| File | 4003 |
| Material | 4004 |
| Sales | 4005 |
| Engineering | 4006 |
| Production | 4007 |
| Maintenance | 4008 |
| Quality | 4009 |
| Settings | 4010 |
| Training | 4011 |
| Notification | 4012 |

## DB Config

- Host: localhost, Port: 5432, DB: aerospace_erp, User: postgres, Password: postgres

## Auth

- Login: `POST http://localhost:4001/api/auth/login` with `{"email":"user2@test.com","password":"Temp@123456"}`
- Token key: `data.accessToken`

## Schema Pattern

All optional fields use `.nullish()` (NOT `.optional()`) because frontend sends `null` for empty fields:
```js
z.string().nullish()
```

## Encryption

- AES-256-GCM via `@aerospace/shared-utils`
- Hooks: `beforeCreate` (encrypt), `afterCreate` (decrypt), `beforeUpdate` (encrypt), `afterUpdate` (decrypt), `afterFind` (decrypt)
- Fields marked `encrypted: true` in Sequelize models

## PM2 (Server)

- Start all: `cd ~/AERO/backend && pm2 start ecosystem.config.js --env production && pm2 save`
- Restart all: `pm2 restart all`
- Delete all + restart clean: `pm2 delete all && cd ~/AERO/backend && pm2 start ecosystem.config.js --env production && pm2 save`
