# Aerospace ERP — Backend

Monorepo for all backend microservices. Built with **Express**, **Sequelize** (PostgreSQL), **JWT** auth, and **npm workspaces**.

---

## Monorepo Structure

```
backend/
├── .env                              # Shared environment variables
├── package.json                      # Root workspace config
├── node_modules/                     # Hoisted dependencies
├── uploads/                          # Local file storage root
│
├── packages/
│   ├── config/                       # @aerospace/config
│   │   └── src/index.js              # Reads .env, exports per-service configs
│   │
│   └── shared-utils/                 # @aerospace/shared-utils
│       └── src/
│           ├── index.js              # Re-exports everything
│           ├── database.js           # createSequelizeConnection() factory
│           ├── jwt.js                # signToken, verifyToken
│           ├── response.js           # sendSuccess, sendError, sendPaginated
│           ├── errors.js             # AppError, NotFoundError, etc.
│           └── password.js           # hashPassword, verifyPassword
│
└── apps/
    ├── auth-service/                 # @aerospace/auth-service — port 4001
    │   ├── package.json
    │   └── src/
    │       ├── server.js             # Express entry point
    │       ├── config/               # Wraps @aerospace/config
    │       ├── models/               # Sequelize models (User, Role, etc.)
    │       ├── controllers/          # Route handlers
    │       ├── routes/               # Express routers
    │       ├── middleware/           # auth, rbac, validation, errorHandler
    │       ├── schemas/              # Zod + OpenAPI specs
    │       ├── services/             # Business logic
    │       └── utils/                # swagger, kafka, seed
    │
    └── file-service/                 # @aerospace/file-service — port 4003
        ├── package.json
        └── src/
            ├── server.js             # Express entry point
            ├── config/               # Wraps @aerospace/config
            ├── models/               # File, StorageConfig
            ├── controllers/          # fileController
            ├── routes/               # health, file CRUD
            ├── middleware/           # auth, errorHandler
            ├── schemas/              # Zod + OpenAPI specs
            ├── services/             # storage providers (S3/GCS/R2/Local)
            └── utils/                # swagger, kafka

    └── gateway/                      # @aerospace/gateway — port 4000
        ├── package.json
        └── src/
            ├── server.js             # Express entry point
            ├── config/               # Wraps @aerospace/config
            ├── middleware/           # errorHandler
            └── utils/                # merged swagger builder
```

---

## Configuration Flow

```
.env                                    @aerospace/config                    apps/<service>/src/config/index.js
─────────────────────                   ─────────────────────                ─────────────────────────────────
DB_HOST=localhost                       const dbConfig = {                   const { authServiceConfig } = require('@aerospace/config')
DB_PORT=5432                             host, port, name,                   const config = authServiceConfig
DB_NAME=aerospace_erp                    user, password }
DB_USER=postgres                                                              → { port: 4000,
DB_PASSWORD=postgres                   const jwtConfig = { secret,              nodeEnv: 'development',
GATEWAY_PORT=4000                       accessExpiresIn, refreshExpiresIn }     authServicePort: 4001,
AUTH_SERVICE_PORT=4001                                                                          fileServicePort: 4003 }
FILE_SERVICE_PORT=4003                                                        jwt: { secret, accessExpiresIn, refreshExpiresIn },
JWT_SECRET=...                         const kafkaConfig = { broker,           kafka: { broker, clientId },
JWT_ACCESS_EXPIRES_IN=1d                clientId }                             redis: { url } }
JWT_REFRESH_EXPIRES_IN=7d
KAFKA_BROKER=localhost:9092            const authServiceConfig = {
KAFKA_CLIENT_ID=aerospace-erp           port: 4001, nodeEnv, db, jwt, kafka }
REDIS_URL=redis://localhost:6377
NODE_ENV=development                   const fileServiceConfig = {
                                         port: 4003, nodeEnv, db, jwt, kafka }
                                       const partServiceConfig = {
                                         port: 4002, nodeEnv, db, jwt, kafka }
```

Every service gets its own config object. They share the same `db`, `jwt`, and `kafka` sub-configs (same database, same JWT secret). The gateway config is simpler — it only holds downstream service ports (no database, no JWT).

---

## Database Connection (Shared Factory)

Both services connect to the same PostgreSQL database, each with their own Sequelize instance.

```
createSequelizeConnection(Sequelize, dbConfig, nodeEnv)

→ new Sequelize(db.name, db.user, db.password, {
    host, port,
    dialect: 'postgres',
    logging: dev ? console.log : false,
    pool: { max: 10, min: 0, acquire: 30000, idle: 10000 },
    define: { timestamps: true, underscored: true, paranoid: true },
  })
```

Each service's `src/config/database.js`:

```js
const { Sequelize } = require('sequelize')
const { createSequelizeConnection } = require('@aerospace/shared-utils')
const { config } = require('./index')
const sequelize = createSequelizeConnection(Sequelize, config.db, config.nodeEnv)
module.exports = sequelize
```

The factory lives in `packages/shared-utils/src/database.js` — shared code, separate instances.

---

## Startup Flow (Services with DB)

Auth-service and file-service follow this flow. The gateway is stateless (no database, no models).

```
npm run dev:<name>
    │
    ▼
nodemon src/server.js
    │
    ▼
Express app created
  ├── cors()
  ├── helmet()
  ├── morgan('dev')
  ├── express.json()
  ├── express.urlencoded()
  ├── express.static('/uploads')
  ├── Swagger UI at /api-docs
  ├── Routes mounted at /api
  └── Global error handler
    │
    ▼
sequelize.authenticate()  →  PostgreSQL connected
    │
    ▼
if (dev) sequelize.sync({ alter: true })  →  Tables synced
    │
    ▼
app.listen(port)
```

### Gateway Startup Flow

```
npm run dev:gateway
    │
    ▼
nodemon apps/gateway/src/server.js
    │
    ▼
Express app created
  ├── cors(), helmet(), morgan()
  ├── Proxy routes mounted (/auth/*, /files/*)
  ├── Health check route mounted (/health)
  └── Global error handler
    │
    ▼
Fetch service specs for merged Swagger
  ├── auth-service on port 4001  (gracefully skipped if down)
  ├── file-service on port 4003  (gracefully skipped if down)
  └── Merge paths + components
    │
    ▼
Swagger UI mounted at /api-docs
    │
    ▼
app.listen(4000)
```

---

## Services Overview

### Auth Service — port 4001

| Layer | Files |
|---|---|
| Entry | `src/server.js` |
| Models | `User`, `Role`, `Department`, `Permission`, `RolePermission`, `UserPermission`, `LoginLog`, `StorageConfig` |
| Routes | `/api/auth/*`, `/api/health`, `/api/roles`, `/api/permissions`, `/api/departments`, `/api/users`, `/api/admin` |
| Controllers | auth, role, permission, department, user, admin |
| Middleware | `authenticate` (JWT), `requirePermission`, `requireRole`, `validateZod`, `errorHandler` |
| Services | auth (login/register/tokens), role, permission, department, user |
| Auth | Email/password with Argon2id (legacy bcrypt hashes verified and transparently rehashed on login), JWT access + refresh tokens, RBAC with role-level + user-level permissions |
| Admin | Storage config CRUD at `/api/admin/storage-config` (SYSTEM_ADMIN only) |

### File Service — port 4003

| Layer | Files |
|---|---|
| Entry | `src/server.js` |
| Models | `File`, `StorageConfig` (reads same table as auth-service) |
| Routes | `/api/health`, `/api/files/*` |
| Controllers | file (upload, get, list, delete) |
| Middleware | `authenticate` (JWT), `requirePermission`, `errorHandler` |
| Services | `StorageService` with 4 providers: `S3Provider`, `GCSProvider`, `R2Provider`, `LocalProvider` |
| Upload | Multipart via multer (memory storage), 100 MB limit |

No seed script — file-service is stateless for config (reads `StorageConfig` set by auth-service).

### API Gateway — port 4000

The gateway is the **single recommended entry point** for frontend/API consumers. Each microservice remains independently accessible on its own port for debugging.

| Feature | Details |
|---|---|
| Entry | `src/server.js` |
| Proxy | `http-proxy-middleware` — `/auth/*` → auth-service, `/files/*` → file-service |
| Swagger | Merged spec from all services at `/api-docs` |
| Health | `GET /health` probes all downstream services |
| No DB | Stateless — no database connection needed |

| Gateway Path | Proxied To |
|---|---|
| `GET /auth/health` | `http://localhost:4001/api/health` |
| `POST /auth/login` | `http://localhost:4001/api/auth/login` |
| `POST /auth/register` | `http://localhost:4001/api/auth/register` |
| `GET /auth/roles` | `http://localhost:4001/api/roles` |
| `GET /auth/permissions` | `http://localhost:4001/api/permissions` |
| `GET /auth/departments` | `http://localhost:4001/api/departments` |
| `GET /auth/users` | `http://localhost:4001/api/users` |
| `GET /admin/storage-config` | `http://localhost:4001/api/admin/storage-config` |
| `GET /files/health` | `http://localhost:4003/api/health` |
| `POST /files/upload` | `http://localhost:4003/api/files/upload` |
| `GET /files` | `http://localhost:4003/api/files` |
| `GET /files/:id` | `http://localhost:4003/api/files/:id` |
| `DELETE /files/:id` | `http://localhost:4003/api/files/:id` |

---

## API Endpoints

### Auth Service (`localhost:4001/api`)

| Method | Path | Auth | Description |
|---|---|---|---|
| POST | `/auth/register` | — | Register user |
| POST | `/auth/login` | — | Login, returns tokens |
| POST | `/auth/refresh` | — | Refresh access token |
| POST | `/auth/logout` | Bearer | Logout |
| GET | `/auth/me` | Bearer | Current user profile |
| GET | `/health` | — | Health check |
| GET | `/roles` | Bearer | List roles |
| POST | `/roles` | Bearer+RBAC | Create role |
| GET | `/permissions` | Bearer | List permissions |
| GET | `/departments` | Bearer | List departments |
| GET | `/users` | Bearer | List users |
| PATCH | `/users/:id/permissions` | Bearer+RBAC | Set user-level permissions |
| GET | `/admin/storage-config` | SYSTEM_ADMIN | List storage configs |
| POST | `/admin/storage-config` | SYSTEM_ADMIN | Create + test storage config |
| POST | `/admin/storage-config/test` | SYSTEM_ADMIN | Test connection only |
| PATCH | `/admin/storage-config/:id/toggle` | SYSTEM_ADMIN | Activate/deactivate |
| DELETE | `/admin/storage-config/:id` | SYSTEM_ADMIN | Delete config |

### File Service (`localhost:4003/api`)

| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/health` | — | Health check |
| POST | `/files/upload` | Bearer | Upload file (multipart) |
| GET | `/files` | Bearer | List files (paginated) |
| GET | `/files/:id` | Bearer | Get file metadata |
| DELETE | `/files/:id` | SYSTEM_ADMIN | Delete file+blob |

### API Gateway (`localhost:4000`)

| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/health` | — | Gateway health (probes all services) |
| GET | `/api-docs` | — | Combined Swagger UI for all services |
| GET | `/auth/health` | — | Auth service health |
| POST | `/auth/login` | — | Login |
| POST | `/auth/register` | — | Register |
| POST | `/auth/refresh` | — | Refresh token |
| POST | `/auth/logout` | Bearer | Logout |
| GET | `/auth/me` | Bearer | Current user |
| GET | `/auth/roles` | Bearer | List roles |
| GET | `/auth/permissions` | Bearer | List permissions |
| GET | `/auth/departments` | Bearer | List departments |
| GET | `/auth/users` | Bearer | List users |
| GET | `/admin/storage-config` | SYSTEM_ADMIN | Storage configs |
| GET | `/files/health` | — | File service health |
| POST | `/files/upload` | Bearer | Upload file |
| GET | `/files` | Bearer | List files |
| GET | `/files/:id` | Bearer | Get file |
| DELETE | `/files/:id` | SYSTEM_ADMIN | Delete file |

---

## Database Tables

```
departments
├── id (UUID PK)
├── name (unique)
├── slug (unique)
└── ...

roles
├── id (UUID PK)
├── department_id → departments.id
├── name
├── slug (unique)
└── ...

permissions
├── id (UUID PK)
├── name
├── slug (unique)
├── module
└── ...

role_permissions
├── role_id → roles.id
├── permission_id → permissions.id
└── ...

users
├── id (UUID PK)
├── email (unique)
├── password_hash
├── department_id → departments.id
├── role_id → roles.id
├── employee_code (unique)
└── ...

user_permissions
├── user_id → users.id
├── permission_id → permissions.id
└── ...

login_logs
├── id (UUID PK)
├── user_id → users.id
├── email, ip_address, user_agent
├── login_method, success
├── logout_at
└── ...

storage_configs
├── id (UUID PK)
├── provider ('local'|'s3'|'gcs'|'r2')
├── config (JSONB)
├── is_active
└── created_by

files
├── id (UUID PK)
├── original_name
├── key (UUID + extension)
├── mimetype
├── size (bytes)
├── provider
├── uploaded_by
└── ...
```

Shared tables between services: `storage_configs` (auth-service writes, file-service reads).

---

## Storage Architecture

```
auth-service                              file-service
┌─────────────────────┐                  ┌──────────────────────┐
│  Admin UI           │                  │  POST /files/upload  │
│  POST /admin/       │                  │  GET /files          │
│  storage-config     │                  │  DELETE /files/:id   │
│         │           │                  │         │            │
│         ▼           │                  │         ▼            │
│  StorageConfig      │                  │  StorageService      │
│  .create()          │                  │  .getProvider()      │
│  .update()          │                  │         │            │
│  .delete()          │                  │         ▼            │
│         │           │                  │  ┌──────────────┐    │
│         ▼           │                  │  │ S3Provider   │    │
│  storageService     │                  │  │ GCSProvider  │    │
│  .invalidateCache() │                  │  │ R2Provider   │    │
└─────────────────────┘                  │  │ LocalProvider│    │
                                         │  └──────────────┘    │
       ▲                                └──────────────────────┘
       │ reads same table
       ▼
┌──────────────────────────────────────────────┐
│              PostgreSQL                       │
│  storage_configs  (1 active row)             │
│  files            (file metadata)            │
└──────────────────────────────────────────────┘
```

When admin creates/activates a storage config in auth-service, it calls `storageService.invalidateCache()`. The file-service's `StorageService` lazily re-reads the active config on the next request.

---

## Scripts

Run from `backend/`:

| Script | What it does |
|---|---|
| `npm run dev` | Starts all workspaces in dev mode |
| `npm run test` | Runs tests in all workspaces |
| `npm run dev:auth` | `nodemon apps/auth-service/src/server.js` on port 4001 |
| `npm run seed:auth` | Seeds DB with roles, permissions, admin user |
| `npm run test:auth` | Jest in auth-service |
| `npm run dev:file` | `nodemon apps/file-service/src/server.js` on port 4003 |
| `npm run test:file` | Jest in file-service |
| `npm run dev:gateway` | `nodemon apps/gateway/src/server.js` on port 4000 |
| `npm run test:gateway` | Jest in gateway |

---

## Adding a New Service

1. Create `apps/<name>/` with the same structure (server.js, config/, models/, routes/, controllers/, middleware/, schemas/, utils/)
2. Add `"@aerospace/config": "*"` and `"@aerospace/shared-utils": "*"` to its dependencies
3. Add `<NAME>_SERVICE_PORT` to `.env` and `<name>ServiceConfig` to `packages/config/src/index.js`
4. Add scripts to root `package.json`: `dev:<name>`, `test:<name>`
5. Root workspace pattern `"apps/*"` auto-discovers it — `npm install` links it
6. **Register in the gateway** (`apps/gateway/src/server.js`):
   - Add an entry to the `services` array with `name`, `prefix`, `port` (from `config.<name>Port`), and `rewriteTo`
   - Add an entry to `swaggerServices` array in the `start()` function for spec merging

### Cross-service data rules

Any new service **must** follow these rules when consuming data owned by another service:

| Rule | Implementation |
|---|---|
| **Never query another service's DB tables directly** | Each service owns its own tables exclusively |
| **Use internal API endpoints for reads** | Data owner exposes `GET /internal/<resource>` with `X-API-Key` auth |
| **Cache in Redis via `createCachedResource()`** | Use the shared helper from `@aerospace/shared-utils` |
| **Subscribe to Kafka for invalidation** | Data owner publishes `<resource>-updated` topic; consumer invalidates Redis |
| **Warm cache on startup** | Call `.get()` after `startConsumer()` to avoid stale reads after deploy |
| **Use shared `requirePermission` for auth** | Import from `@aerospace/shared-utils` — never duplicate locally |

See `packages/shared-utils/README.md` → "Consuming Another Service's Data" for the full pattern and storage-config reference implementation.
