const Redis = require('ioredis')

let client = null

function getRedisClient(url) {
  if (!client) {
    client = new Redis(url || 'redis://localhost:6379', { maxRetriesPerRequest: 2, lazyConnect: false })
    client.on('error', (err) => console.error('Redis error:', err.message))
  }
  return client
}

async function redisGet(key) {
  try {
    const value = await getRedisClient().get(key)
    return value == null ? null : value
  } catch (err) {
    console.error(`Redis GET ${key} error:`, err.message)
    return null
  }
}

async function redisSet(key, value, ttlSeconds) {
  try {
    if (ttlSeconds && ttlSeconds > 0) {
      await getRedisClient().set(key, value, 'EX', ttlSeconds)
    } else {
      await getRedisClient().set(key, value)
    }
    return true
  } catch (err) {
    console.error(`Redis SET ${key} error:`, err.message)
    return false
  }
}

async function redisDel(...keys) {
  if (!keys || keys.length === 0) return
  try {
    await getRedisClient().del(...keys)
  } catch (err) {
    console.error('Redis DEL error:', err.message)
  }
}

async function redisExpire(key, ttlSeconds) {
  try {
    await getRedisClient().expire(key, ttlSeconds)
  } catch (err) {
    console.error(`Redis EXPIRE ${key} error:`, err.message)
  }
}

async function closeRedis() {
  if (client) {
    await client.quit()
    client = null
  }
}

module.exports = { getRedisClient, closeRedis, redisGet, redisSet, redisDel, redisExpire }