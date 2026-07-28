# File Service (`@aerospace/file-service`)

Microservice for file upload, download, and management. Runs on port **4003**.

---

## Directory Structure

```
apps/file-service/
├── package.json
├── jest.config.js
├── uploads/                          # Local provider storage root
└── src/
    ├── server.js                     # Express app entry point
    ├── config/
    │   ├── index.js                  # Wraps @aerospace/config → fileServiceConfig
    │   └── database.js               # Sequelize connection (shared factory)
    ├── models/
    │   ├── index.js                  # Exports { StorageConfig, File, sequelize }
    │   ├── StorageConfig.js          # storage_configs table (active provider config)
    │   └── File.js                   # files table (file metadata)
    ├── services/
    │   ├── index.js                  # Exports { storageService }
    │   └── storage/
    │       ├── StorageService.js     # Provider cache/dispatch layer
    │       └── providers/
    │           ├── S3Provider.js     # AWS S3
    │           ├── GCSProvider.js    # Google Cloud Storage
    │           ├── R2Provider.js     # Cloudflare R2 (S3-compatible)
    │           └── LocalProvider.js  # Local filesystem
    ├── controllers/
    │   ├── index.js                  # Exports { fileController }
    │   └── file.controller.js       # Route handlers
    ├── routes/
    │   ├── index.js                  # Mounts /health, /files
    │   ├── health.routes.js          # GET /health
    │   └── file.routes.js            # POST /upload, GET /, GET /:id, DELETE /:id
    ├── middleware/
    │   ├── index.js                  # Exports { authenticate, requirePermission, errorHandler }
    │   ├── auth.middleware.js        # JWT verification, permission guard
    │   └── errorHandler.js           # Global error handler
    ├── schemas/
    │   ├── index.js                  # Aggregates all schemas
    │   ├── registry.js               # OpenAPI registry
    │   ├── health.schema.js          # Health check swagger spec
    │   └── file.schema.js            # File endpoints swagger spec
    └── utils/
        ├── swagger.js                # OpenAPI spec generator
        └── kafka.js                  # Kafka producer/consumer helpers
```

---

## Startup Flow

### 1. `npm run dev:file` (from root `backend/`)
Runs `nodemon src/server.js` inside the file-service workspace.

### 2. `src/server.js`
1. Loads config from `src/config/index.js` (→ `@aerospace/config` → `fileServiceConfig`)
2. Creates Express app with middleware: `cors`, `helmet`, `morgan`, `json`, `urlencoded`
3. Serves `/uploads` as static files (for LocalProvider)
4. Mounts Swagger UI at `/api-docs`
5. Mounts all routes at `/api`
   - `/api/health` — health check
   - `/api/files` — file CRUD
6. Registers global error handler
7. Connects to PostgreSQL via Sequelize
8. In dev mode, syncs all models (`alter: true`)
9. Listens on `FILE_SERVICE_PORT` (default: 4003)

### 3. Config Resolution

```
.env                          @aerospace/config              src/config/index.js
  FILE_SERVICE_PORT=4003  →   fileServiceConfig         →    { config }
  DB_HOST=localhost            .port=4003
  DB_NAME=aerospace_erp       .nodeEnv='development'
  JWT_SECRET=...              .db={ host, port, name, user, password }
  ...                         .jwt={ secret, expiresIn }
                              .kafka={ broker, clientId }
```

### 4. Database Connection

```
src/config/database.js
  const { Sequelize } = require('sequelize')
  const { createSequelizeConnection } = require('@aerospace/shared-utils')
  const sequelize = createSequelizeConnection(Sequelize, config.db, config.nodeEnv)
```

`createSequelizeConnection` (shared util) instantiates:

```
new Sequelize(db.name, db.user, db.password, {
  host: db.host,
  port: db.port,
  dialect: 'postgres',
  logging: nodeEnv === 'development' ? console.log : false,
  pool: { max: 10, min: 0, acquire: 30000, idle: 10000 },
  define: { timestamps: true, underscored: true, paranoid: true },
})
```

---

## Database Tables

### `storage_configs` — Active storage provider configuration

| Column | Type | Notes |
|---|---|---|
| `id` | UUID | PK |
| `provider` | VARCHAR(20) | `local`, `s3`, `gcs`, or `r2` |
| `config` | JSONB | Provider-specific credentials/settings |
| `is_active` | BOOLEAN | Only one active at a time |
| `created_by` | UUID | User who created it |

Managed by **auth-service** admin UI but read by **file-service** at runtime.

### `files` — Uploaded file metadata

| Column | Type | Notes |
|---|---|---|
| `id` | UUID | PK |
| `original_name` | VARCHAR(500) | Client-side filename |
| `key` | VARCHAR(500) | Storage key (UUID + extension) |
| `mimetype` | VARCHAR(100) | e.g. `image/png` |
| `size` | BIGINT | Bytes |
| `provider` | VARCHAR(20) | Which provider stored the blob |
| `uploaded_by` | UUID | User who uploaded |

Files are soft-deleted (`paranoid: true`).

---

## API Endpoints

All endpoints (except health) require a `Bearer <token>` header.

### `GET /api/health`
Response: `{ status: "ok", service: "file-service", timestamp: "..." }`

### `POST /api/files/upload`
- Auth: any authenticated user
- Body: `multipart/form-data` with field `file`
- File limit: 100 MB
- Flow:
  1. Validates file exists
  2. Generates key: `{uuid}{ext}`
  3. Gets active provider from `StorageConfig` (cached)
  4. Uploads buffer via provider
  5. Creates `File` record in DB
  6. Returns file metadata with URL

### `GET /api/files`
- Auth: any authenticated user
- Query: `limit` (default 50, max 200), `offset` (default 0)
- Returns paginated list of file metadata

### `GET /api/files/:id`
- Auth: any authenticated user
- Returns single file metadata

### `DELETE /api/files/:id`
- Auth: requires `SYSTEM_ADMIN` permission
- Flow:
  1. Finds file record
  2. Deletes blob from storage provider
  3. Soft-deletes file record

---

## Upload Flow (detail)

```
Client                          File Service                      Provider          DB
  │                                  │                               │               │
  │  POST /api/files/upload          │                               │               │
  │  (multipart, Bearer token)       │                               │               │
  │ ──────────────────────────────►  │                               │               │
  │                                  │                               │               │
  │                           auth.middleware: verify JWT            │               │
  │                                  │                               │               │
  │                           multer: parse multipart → req.file    │               │
  │                                  │                               │               │
  │                           fileController.upload:                │               │
  │                             ├─ key = uuidv4() + ext             │               │
  │                             ├─ storageService.getProvider()     │               │
  │                             │    └─ StorageConfig.findOne() ───────────────►  │
  │                             │    └─ new ProviderClass(config)   │               │
  │                             ├─ storageService.upload() ──────────────────►    │
  │                             │    └─ provider.upload(buffer,key) │               │
  │                             ├─ File.create() ─────────────────────────────────►│
  │                             └─ return { id, url, ... }          │               │
  │  ◄──────────────────────────── 201 Created                      │               │
```

---

## Storage Provider Selection

`StorageService.getProvider()`:

1. Queries `storage_configs` for `isActive = true`, ordered by `createdAt DESC`
2. Computes hash of `provider + JSON.stringify(config)`
3. If cached instance's hash matches, returns cached instance (fast path)
4. Otherwise, instantiates the matching provider class, caches it, returns it
5. `invalidateCache()` is called when admin changes config (via auth-service → Kafka or direct)

Provider mapping:

| DB `provider` | Class | SDK |
|---|---|---|
| `local` | `LocalProvider` | `fs` (built-in) |
| `s3` | `S3Provider` | `@aws-sdk/client-s3` |
| `gcs` | `GCSProvider` | `@google-cloud/storage` |
| `r2` | `R2Provider` | `@aws-sdk/client-s3` (S3-compatible endpoint) |

---

## Shared Packages

| Package | Role |
|---|---|
| `@aerospace/config` | Reads `.env`, exports typed config objects per service (`fileServiceConfig`, `authServiceConfig`, etc.) |
| `@aerospace/shared-utils` | JWT helpers, response helpers, error classes, `createSequelizeConnection()` |

---

## Running

```bash
# From backend/ (root workspace):
npm run dev:file              # Nodemon, auto-restart on changes

# From apps/file-service/:
npm run dev                   # Same thing
npm run start                 # Production start
npm run test                  # Jest (--passWithNoTests)
```
