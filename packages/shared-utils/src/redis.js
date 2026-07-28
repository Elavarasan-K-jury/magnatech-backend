const Redis = require('ioredis')

let client = null

function getRedisClient(url) {
  if (!client) {
    client = new Redis(url || 'redis://localhost:6379')
    client.on('error', (err) => console.error('Redis error:', err.message))
  }
  return client
}

async function closeRedis() {
  if (client) {
    await client.quit()
    client = null
  }
}

module.exports = { getRedisClient, closeRedis }