'use strict'

/**
 * Redis Cache Middleware for Express Routes
 *
 * Provides transparent caching for GET endpoints with automatic invalidation on writes.
 *
 * Usage:
 *   const { cacheMiddleware, invalidateCache } = require('@aerospace/shared-utils')
 *
 *   // Cache a list endpoint (60s TTL)
 *   router.get('/', authenticate, cacheMiddleware('materials:customers', 60), handler)
 *
 *   // Cache a detail endpoint (120s TTL)
 *   router.get('/:id', authenticate, cacheMiddleware('materials:customers', 120), handler)
 *
 *   // Invalidate on write
 *   router.post('/', authenticate, invalidateCache('materials:customers'), handler)
 */

const { getRedisClient } = require('./redis')

const DEFAULT_TTL = 60
const MAX_CACHE_SIZE = 10000

/**
 * Build a cache key from request
 */
function buildCacheKey(prefix, req) {
  const parts = [prefix]

  // Add full path so /users/:id, /:id/permissions, /:id/permission-actions don't collide
  if (req.path) {
    parts.push(req.path.replace(/^\//, '').replace(/\//g, ':'))
  }

  // Add route params
  if (req.params) {
    for (const [key, value] of Object.entries(req.params)) {
      if (value) parts.push(`${key}=${value}`)
    }
  }

  // Keep plant-scoped responses separate (and the all-plants view distinct)
  const plantId = req.plant?.plantId || req.get?.('X-Plant-Id')
  if (plantId && plantId !== 'all') parts.push(`plant=${plantId}`)
  else if (req.plant?.allPlants || plantId === 'all') parts.push('plant=all')

  // Add query params (sorted for consistency)
  if (req.query && Object.keys(req.query).length > 0) {
    const sorted = Object.keys(req.query).sort().map(k => `${k}=${req.query[k]}`)
    parts.push(sorted.join('&'))
  }

  return parts.join(':')
}

/**
 * Cache middleware — caches GET responses in Redis
 * @param {string} prefix - Cache key prefix (e.g. 'materials:customers')
 * @param {number} ttlSeconds - Time-to-live in seconds (default 60)
 */
function cacheMiddleware(prefix, ttlSeconds = DEFAULT_TTL) {
  return async (req, res, next) => {
    // Only cache GET requests
    if (req.method !== 'GET') return next()

    try {
      const redis = getRedisClient()
      const key = `cache:${buildCacheKey(prefix, req)}`

      const cached = await redis.get(key)
      if (cached) {
        const data = JSON.parse(cached)
        res.setHeader('X-Cache', 'HIT')
        return res.json(data)
      }

      // Cache miss — intercept res.json to capture the response
      const originalJson = res.json.bind(res)
      res.json = (body) => {
        // Only cache successful responses
        if (res.statusCode >= 200 && res.statusCode < 300) {
          redis.set(key, JSON.stringify(body), 'EX', ttlSeconds).catch(() => {})
        }
        res.setHeader('X-Cache', 'MISS')
        return originalJson(body)
      }

      next()
    } catch (err) {
      // Redis down — proceed without cache
      next()
    }
  }
}

/**
 * Cache invalidation middleware — clears cache on POST/PUT/DELETE/PATCH
 * @param {string} prefix - Cache key prefix to invalidate
 */
function invalidateCache(prefix) {
  return async (req, res, next) => {
    try {
      const redis = getRedisClient()

      // Intercept res.json to invalidate before the response is sent, so a
      // read that races the write can never be served from a stale key.
      const originalJson = res.json.bind(res)
      res.json = async (body) => {
        // Only invalidate on successful mutations
        if (res.statusCode >= 200 && res.statusCode < 300) {
          try {
            const pattern = `cache:${prefix}:*`
            const baseKey = `cache:${prefix}`

            // Delete the base list cache too
            await redis.del(baseKey)

            // Find and delete all matching keys (SCAN, with a hard deadline so
            // a slow/hung Redis can never stall the response indefinitely)
            const keysToDelete = []
            await new Promise((resolve) => {
              let done = false
              const finish = () => {
                if (done) return
                done = true
                clearTimeout(timer)
                resolve()
              }
              const timer = setTimeout(finish, 2000)
              try {
                const stream = redis.scanStream({ match: pattern, count: 100 })
                stream.on('data', (keys) => {
                  if (keys && keys.length) keysToDelete.push(...keys)
                })
                stream.on('end', finish)
                stream.on('error', finish)
              } catch (_) {
                finish()
              }
            })

            if (keysToDelete.length > 0) {
              await redis.del(...keysToDelete)
            }
          } catch (_) {
            // Cache errors never fail the mutation
          }
        }
        return originalJson(body)
      }

      next()
    } catch (err) {
      next()
    }
  }
}

/**
 * Direct cache operations (for services that need manual control)
 */
async function cacheGet(key) {
  try {
    const redis = getRedisClient()
    const value = await redis.get(`cache:${key}`)
    return value ? JSON.parse(value) : null
  } catch {
    return null
  }
}

async function cacheSet(key, value, ttlSeconds = DEFAULT_TTL) {
  try {
    const redis = getRedisClient()
    await redis.set(`cache:${key}`, JSON.stringify(value), 'EX', ttlSeconds)
    return true
  } catch {
    return false
  }
}

async function cacheDel(...keys) {
  try {
    const redis = getRedisClient()
    await redis.del(...keys.map(k => `cache:${k}`))
  } catch {}
}

async function cacheInvalidatePattern(prefix) {
  try {
    const redis = getRedisClient()
    const pattern = `cache:${prefix}:*`
    const baseKey = `cache:${prefix}`
    await redis.del(baseKey)

    const stream = redis.scanStream({ match: pattern, count: 100 })
    const keysToDelete = []
    await new Promise((resolve) => {
      stream.on('data', (keys) => {
        if (keys && keys.length) keysToDelete.push(...keys)
      })
      stream.on('end', resolve)
    })
    if (keysToDelete.length > 0) {
      await redis.del(...keysToDelete)
    }
  } catch {}
}

module.exports = {
  cacheMiddleware,
  invalidateCache,
  cacheGet,
  cacheSet,
  cacheDel,
  cacheInvalidatePattern,
  buildCacheKey,
}
