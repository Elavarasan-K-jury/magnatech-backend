# @aerospace/shared-utils

Shared utilities for all ERP microservices.

## Exports

```js
const {
  hashPassword, verifyPassword, needsPasswordRehash,  // Argon2id + bcrypt compatibility
  signToken, verifyToken,         // JWT sign/verify
  sendSuccess, sendError, sendPaginated,  // Express response helpers
  AppError, NotFoundError, UnauthorizedError, ForbiddenError, ValidationError,  // Error classes
  createSequelizeConnection,      // Sequelize instance factory
  getRedisClient, closeRedis,    // Redis singleton
  createCachedResource,           // Cross-service cached data helper
  setInternalApiKey, callInternalApi,  // Internal API client
  configurePermissionMiddleware, requirePermission,  // Permission check middleware
} = require('@aerospace/shared-utils')
```

---

## Consuming Another Service's Data

This pattern is the **standard, documented approach** for any service that needs data owned by another service.

### Rule

**Never query another service's database tables directly.**  
Each service is the sole owner of its own tables. To consume another service's data, use:

1. An **internal API endpoint** exposed by the owning service (protected by `X-API-Key`)
2. The `createCachedResource()` helper for caching + invalidation
3. A **Kafka event** published by the owning service when the data changes

### Reference Implementation: Storage Config

**Auth-service** owns the `storage_configs` table and:
- Exposes `GET /internal/storage-config/active` (protected by `X-API-Key` header)
- Publishes `storage-config-updated` Kafka event on every create/toggle/delete

**File-service** consumes storage config data and:
- Uses `createCachedResource()` — fetches via the internal API, caches in Redis
- Subscribes to `storage-config-updated` Kafka topic for instant invalidation
- Warms cache on startup (cold start) so no stale reads after deploy

### Using `createCachedResource()`

```js
const { createCachedResource, callInternalApi } = require('@aerospace/shared-utils')

const myResource = createCachedResource({
  redisKey: 'my-namespace:resource',     // Redis key to store cached data
  fetchFn: async () => {                  // Called on cache miss
    const result = await callInternalApi('http://service-owner:PORT/internal/my-endpoint')
    return result.data || null
  },
  subscribeToTopic: 'resource-updated',   // Kafka topic (null = no subscription)
  getKafkaConsumer: async (groupId) => {  // Required if subscribeToTopic is set
    const { Kafka } = require('kafkajs')
    const kafka = new Kafka({ clientId: 'my-service', brokers: ['localhost:9092'] })
    const consumer = kafka.consumer({ groupId })
    await consumer.connect()
    return consumer
  },
})

// In startup:
await myResource.startConsumer()
const data = await myResource.get()  // warm cache on cold start

// At runtime:
const data = await myResource.get()  // returns from Redis, never hits DB directly
```

### Setting up the Internal API Client

Each service must configure the shared API key at startup:

```js
const { setInternalApiKey } = require('@aerospace/shared-utils')

// Use the same INTERNAL_API_KEY from .env (shared across all services)
setInternalApiKey(config.internalApiKey)
```

### Adding a New Internal Endpoint (Data Owner)

1. Create the route handler with `internalAuth` middleware (checks `X-API-Key`)
2. Mount under `/internal` in the service's `server.js`
3. Publish a Kafka event when the data changes

```js
// controllers/internal.controller.js
const { config } = require('../config')

const internalAuth = (req, res, next) => {
  const key = req.headers['x-api-key']
  if (!key || key !== config.internalApiKey) return sendError(res, 'Unauthorized', 401)
  next()
}
```

---

## Permission Checks

The shared `requirePermission` middleware standardizes authorization across all services.

```js
const { configurePermissionMiddleware, requirePermission } = require('@aerospace/shared-utils')

// Configure at startup (once)
configurePermissionMiddleware(config.jwt.secret, 'http://localhost:4001')

// Use in routes
router.get('/protected', requirePermission('INVENTORY_READ'), handler)
```

The middleware:
- Extracts the JWT from the `Authorization: Bearer` header
- If the user has `SYSTEM_ADMIN`, grants access immediately
- Calls auth-service's `GET /internal/check-permission?userId=...&permission=...` for real-time check
- Falls back to JWT claims if auth-service is unreachable

**Future services must never duplicate this middleware locally.**
