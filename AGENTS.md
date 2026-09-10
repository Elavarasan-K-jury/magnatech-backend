# Aerospace ERP — Backend Agent Rules

## CRITICAL: Sequelize Sync / DB Schema

**ALL services MUST use `sequelize.sync({ alter: true })`** — NEVER use `alter: process.env.NODE_ENV !== 'production'`.

This means: when you create or modify ANY Sequelize model (add/remove/rename columns), just restart the service. Sequelize will auto-add/alter columns in the database. No manual `ALTER TABLE` needed.

```js
// CORRECT — always alter
await sequelize.sync({ alter: true })

// WRONG — will skip alter in production
await sequelize.sync({ alter: process.env.NODE_ENV !== 'production' })
```

Every service server.js follows this pattern:
```
backend/apps/{service}/src/server.js
```

When deploying on the server, just run:
```bash
cd ~/AERO/backend && pm2 restart all
```

## Port Assignments

| Service | Port |
|---------|------|
| Gateway | 4000 |
| Auth | 4001 |
| File | 4002 |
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
