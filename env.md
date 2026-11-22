# Environment Variables Reference

All environment variables used in the aerospace ERP system.

---

## 1. PostgreSQL Database

```
DB_HOST=localhost
DB_PORT=5432
DB_NAME=aerospace_erp
DB_USER=postgres
DB_PASSWORD=postgres
```

**Purpose:** PostgreSQL database connection credentials shared by all services.

**Code — `packages/shared-utils/src/database.js`:**
```js
function createSequelizeConnection(serviceName) {
  return new Sequelize(
    process.env.DB_NAME || 'aerospace_erp',
    process.env.DB_USER || 'postgres',
    process.env.DB_PASSWORD || 'postgres',
    {
      host: process.env.DB_HOST || 'localhost',
      port: process.env.DB_PORT || 5432,
      dialect: 'postgres',
    }
  )
}
```

**Real usage — every service connects via:**
```js
const { createSequelizeConnection } = require('@aerospace/shared-utils')
module.exports = createSequelizeConnection('auth-service')
```

---

## 2. Service Ports

```
GATEWAY_PORT=4000
AUTH_SERVICE_PORT=4001
FILE_SERVICE_PORT=4003
MATERIAL_SERVICE_PORT=4004
SALES_SERVICE_PORT=4005
ENGINEERING_SERVICE_PORT=4006
PRODUCTION_SERVICE_PORT=4007
MAINTENANCE_SERVICE_PORT=4008
QUALITY_SERVICE_PORT=4009
```

**Purpose:** Each microservice runs on its own port. Gateway (4000) is the single entry point.

**How gateway routes requests:**
```
Frontend → localhost:4000/api/v1/auth/*       → localhost:4001 (auth-service)
Frontend → localhost:4000/api/v1/material/*    → localhost:4004 (material-service)
Frontend → localhost:4000/api/v1/sales/*       → localhost:4005 (sales-service)
Frontend → localhost:4000/api/v1/quality/*     → localhost:4009 (quality-service)
```

**Code — `apps/gateway/src/server.js`:**
```js
const gatewayPort = process.env.GATEWAY_PORT || 4000
app.listen(gatewayPort, () => {
  console.log(`Gateway running on port ${gatewayPort}`)
})
```

**Code — `apps/auth-service/src/server.js`:**
```js
const port = process.env.AUTH_SERVICE_PORT || 4001
app.listen(port, () => {
  console.log(`Auth service running on port ${port}`)
})
```

---

## 3. JWT Authentication

```
JWT_SECRET=aerospace-erp-jwt-secret-change-in-production
JWT_ACCESS_EXPIRES_IN=1d
JWT_REFRESH_EXPIRES_IN=7d
```

**Purpose:** Token signing and verification for user authentication.

**Code — `packages/shared-utils/src/jwt.js`:**
```js
function signToken(payload, options = {}) {
  return jwt.sign(payload, process.env.JWT_SECRET, {
    expiresIn: options.expiresIn || '1d',
  })
}

function verifyToken(token) {
  return jwt.verify(token, process.env.JWT_SECRET)
}
```

**Real usage — login flow:**
```js
// After OTP verified, create tokens
const accessToken = signToken(
  { userId: user.id, email: user.email },
  { expiresIn: process.env.JWT_ACCESS_EXPIRES_IN || '1d' }
)
const refreshToken = signToken(
  { userId: user.id, type: 'refresh' },
  { expiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d' }
)
```

**Flow:**
```
1. User logs in → server signs JWT with JWT_SECRET
2. Token sent to frontend → stored in localStorage
3. Every request includes token in Authorization header
4. Gateway verifies token with same JWT_SECRET
5. If valid → forwards to service. If invalid → 401
```

---

## 4. Apache Kafka

```
KAFKA_BROKER=localhost:9092
KAFKA_CLIENT_ID=aerospace-erp
```

**Purpose:** Event-driven communication between services.

**Code — `packages/shared-utils/src/kafka.js`:**
```js
const { Kafka } = require('kafkajs')
const kafka = new Kafka({
  clientId: process.env.KAFKA_CLIENT_ID || 'aerospace-erp',
  brokers: [process.env.KAFKA_BROKER || 'localhost:9092'],
})
```

**Real event flow:**
```
1. SalesService creates order
2. Publishes "ORDER_CREATED" event to Kafka
3. ProductionService listens for events
4. Consumes "ORDER_CREATED" → creates WorkOrder + RouteCard
5. MaterialService consumes → creates MaterialRequirement
```

---

## 5. Redis Cache

```
REDIS_URL=redis://localhost:6379
```

**Purpose:** In-memory cache for sessions, rate limiting, and cross-service caching.

**Code — `packages/shared-utils/src/redis.js`:**
```js
const Redis = require('ioredis')
let client = null

function getRedisClient() {
  if (!client) {
    client = new Redis(process.env.REDIS_URL || 'redis://localhost:6379')
  }
  return client
}
```

**Real usage — caching quality plans:**
```js
const { createCachedResource } = require('@aerospace/shared-utils')

const getQualityPlans = createCachedResource('quality-plans', async () => {
  return QualityPlan.findAll()  // First call: hits DB, caches in Redis
})
// Next call: returns from Redis cache (instant)
```

---

## 6. Node Environment

```
NODE_ENV=development
```

**Purpose:** Controls development vs production behavior.

**Code — gateway rate limiting:**
```js
if (process.env.NODE_ENV === 'production') {
  const rateLimit = require('express-rate-limit')
  app.use(rateLimit({
    windowMs: 15 * 60 * 1000,
    max: parseInt(process.env.RATE_LIMIT_GENERAL) || 600,
  }))
}
```

**Controls:**
- Error messages (stack traces hidden in production)
- Logging level (verbose in dev, minimal in prod)
- CORS origins (localhost in dev, domain in prod)
- Rate limiting (off in dev, on in prod)

---

## 7. Internal API Key

```
INTERNAL_API_KEY=erp-internal-dev-key-change-in-production
```

**Purpose:** Service-to-service authentication. Prevents external users from calling internal APIs.

**Code — `packages/shared-utils/src/internalApiClient.js`:**
```js
function setInternalApiKey(apiKey) {
  internalApiKey = apiKey || process.env.INTERNAL_API_KEY
}

async function callInternalApi(serviceUrl, method, path, data) {
  return axios({
    method,
    url: `${serviceUrl}${path}`,
    headers: {
      'x-api-key': internalApiKey,  // Sent with every internal call
    },
    data,
  })
}
```

**Real usage — sales-service calling material-service:**
```js
const inventory = await callInternalApi(
  process.env.MATERIAL_SERVICE_URL,
  'GET',
  '/api/v1/stock/check?partNumber=ABC123'
)
```

**Flow:**
```
1. Gateway receives request from frontend
2. Gateway adds x-api-key header with INTERNAL_API_KEY
3. Forwards to target service
4. Service verifies the key matches INTERNAL_API_KEY
5. If valid → processes. If invalid → 403
```

---

## 8. AES-256-GCM Encryption Key

```
ENCRYPTION_KEY=4232363170a26f9cd63c1d70d7c5297bb3895592bde096d149249d7b059902df
```

**Purpose:** 256-bit key for encrypting sensitive data before storing in database.

**Generate new key:**
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

**Code — `packages/shared-utils/src/keyProvider.js`:**
```js
function getKeyFromEnv() {
  const raw = process.env.ENCRYPTION_KEY
  // Supports 64 hex chars or 44 base64 chars
  if (/^[0-9a-fA-F]{64}$/.test(raw)) {
    return Buffer.from(raw, 'hex')  // → 32-byte key
  }
}
```

**Code — `packages/shared-utils/src/crypto.js`:**
```js
const crypto = require('crypto')
const ALGORITHM = 'aes-256-gcm'

function encrypt(plaintext, key) {
  const iv = crypto.randomBytes(12)  // Unique IV per encryption
  const cipher = crypto.createCipheriv(ALGORITHM, key, iv, {
    authTagLength: 16,
  })
  let ciphertext = cipher.update(plaintext, 'utf8')
  ciphertext = Buffer.concat([ciphertext, cipher.final()])
  const authTag = cipher.getAuthTag()
  // Format: base64(iv 12B + authTag 16B + ciphertext)
  return Buffer.concat([iv, authTag, ciphertext]).toString('base64')
}

function decrypt(encryptedBase64, key) {
  const buf = Buffer.from(encryptedBase64, 'base64')
  const iv = buf.subarray(0, 12)
  const authTag = buf.subarray(12, 28)
  const ciphertext = buf.subarray(28)
  const decipher = crypto.createDecipheriv(ALGORITHM, key, iv, {
    authTagLength: 16,
  })
  decipher.setAuthTag(authTag)
  return decipher.update(ciphertext, null, 'utf8') + decipher.final('utf8')
}
```

**Real usage — User model transparent encryption:**
```js
const { encryptFields } = require('@aerospace/shared-utils')

User.init({ /* ... */ })

// Auto-encrypt on save, auto-decrypt on read
encryptFields(User, ['email', 'firstName', 'lastName'])
```

**What happens in the database:**
```
Before encryption:
  email = "eve@aerospace.com"

After encryption:
  email = "5hQtAA3oV8+QOAPilp24sktjI+9h+usxB1/tfonYiCABfd8lHz..."

On read (Sequelize hooks auto-decrypt):
  user.email = "eve@aerospace.com"  (plaintext returned to code)
```

---

## Deployment Capabilities

```
# true = multi-plant / multi-facility module enabled (default in development).
# false = single facility; plant switching and plant management are hidden.
# Required in production.
MULTI_LEVEL_ORG=true

# Optional, used only when MULTI_LEVEL_ORG=false. If the code is unset or
# inactive, the headquarters plant is used, then the oldest active plant,
# then a new "Main Plant" (MAIN) is created.
DEFAULT_PLANT_CODE=MAIN
DEFAULT_PLANT_NAME=Main Plant
```

**Purpose:** Runtime feature switch, not a build-time frontend flag. The
backend enforces it (plant management routes return 404, and every request is
scoped to one plant) and exposes it to the frontend through
`GET /api/v1/capabilities`. Existing plants and user assignments are preserved,
so flipping the flag back to `true` restores the multi-plant UI and behaviour.
Restart the backend services after changing it and reload open frontend tabs
so they re-read the capability. Access tokens minted under the other mode are
rejected and refreshed automatically. Changing `DEFAULT_PLANT_CODE` while in
single mode takes effect on the next token refresh; re-login applies it
immediately.

---

## Summary Table

| Key | Used By | What Happens Without It |
|---|---|---|
| `DB_HOST` | All services | No database connection |
| `DB_PORT` | All services | No database connection |
| `DB_NAME` | All services | No database connection |
| `DB_USER` | All services | No database connection |
| `DB_PASSWORD` | All services | No database connection |
| `GATEWAY_PORT` | Gateway | Gateway won't start |
| `AUTH_SERVICE_PORT` | Auth service | Auth service won't start |
| `FILE_SERVICE_PORT` | File service | File service won't start |
| `MATERIAL_SERVICE_PORT` | Material service | Material service won't start |
| `SALES_SERVICE_PORT` | Sales service | Sales service won't start |
| `ENGINEERING_SERVICE_PORT` | Engineering service | Engineering service won't start |
| `PRODUCTION_SERVICE_PORT` | Production service | Production service won't start |
| `MAINTENANCE_SERVICE_PORT` | Maintenance service | Maintenance service won't start |
| `QUALITY_SERVICE_PORT` | Quality service | Quality service won't start |
| `JWT_SECRET` | Auth + Gateway | Login fails, tokens invalid |
| `JWT_ACCESS_EXPIRES_IN` | Auth service | Defaults to 1 day |
| `JWT_REFRESH_EXPIRES_IN` | Auth service | Defaults to 7 days |
| `KAFKA_BROKER` | Event services | No inter-service events |
| `KAFKA_CLIENT_ID` | Event services | No inter-service events |
| `REDIS_URL` | Caching/rate-limit | No cache, no rate limiting |
| `NODE_ENV` | All services | Defaults to development |
| `MULTI_LEVEL_ORG` | All services + gateway | Production refuses to boot; development defaults to `true` |
| `DEFAULT_PLANT_CODE` / `DEFAULT_PLANT_NAME` | Auth service (single mode) | Falls back to HQ, oldest active plant, or `MAIN` |
| `INTERNAL_API_KEY` | Gateway + services | Internal API calls rejected |
| `ENCRYPTION_KEY` | All models | Encryption fails, crash |

---

## Architecture Diagram

```
┌─────────────────────────────────────────────────────┐
│                    FRONTEND (3000)                   │
│              NEXT_PUBLIC_API_URL                     │
│         http://localhost:4000/api/v1                 │
└──────────────────────┬──────────────────────────────┘
                       │
                       ▼
┌─────────────────────────────────────────────────────┐
│               GATEWAY (4000)                         │
│  - JWT_SECRET (verify tokens)                       │
│  - INTERNAL_API_KEY (sign internal requests)        │
│  - NODE_ENV (rate limiting)                         │
│  - REDIS_URL (rate limit counter)                   │
└───┬──────┬──────┬──────┬──────┬──────┬──────┬───────┘
    │      │      │      │      │      │      │
    ▼      ▼      ▼      ▼      ▼      ▼      ▼
┌──────┐┌──────┐┌──────┐┌──────┐┌──────┐┌──────┐┌──────┐
│Auth  ││File  ││Sales ││Eng   ││Prod  ││Maint ││Qual  │
│4001  ││4003  ││4005  ││4006  ││4007  ││4008  ││4009  │
└──┬───┘└──┬───┘└──┬───┘└──┬───┘└──┬───┘└──┬───┘└──┬───┘
   │       │       │       │       │       │       │
   ▼       ▼       ▼       ▼       ▼       ▼       ▼
┌─────────────────────────────────────────────────────┐
│              PostgreSQL (5432)                       │
│  DB_NAME=aerospace_erp                              │
│  DB_USER=postgres                                   │
│  DB_PASSWORD=postgres                               │
│                                                     │
│  ┌─────────────────────────────────────────────┐    │
│  │  Encrypted columns (AES-256-GCM):           │    │
│  │  ENCRYPTION_KEY encrypts before INSERT      │    │
│  │  ENCRYPTION_KEY decrypts after SELECT       │    │
│  └─────────────────────────────────────────────┘    │
└─────────────────────────────────────────────────────┘
         │                        │
         ▼                        ▼
┌─────────────────┐    ┌─────────────────┐
│  Kafka (9092)   │    │  Redis (6379)   │
│  KAFKA_BROKER   │    │  REDIS_URL      │
│  Events between │    │  Cache +        │
│  services       │    │  Rate limiting  │
└─────────────────┘    └─────────────────┘
```
