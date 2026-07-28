const { getRedisClient } = require('./redis')

function createCachedResource({ redisKey, fetchFn, subscribeToTopic, getKafkaConsumer }) {
  let consumer = null

  async function get() {
    const redis = getRedisClient()
    const cached = await redis.get(redisKey)
    if (cached) {
      return JSON.parse(cached)
    }
    const fresh = await fetchFn()
    if (fresh) {
      await redis.set(redisKey, JSON.stringify(fresh))
    }
    return fresh
  }

  async function invalidate() {
    const redis = getRedisClient()
    await redis.del(redisKey)
  }

  async function update(payload) {
    const redis = getRedisClient()
    await redis.set(redisKey, JSON.stringify(payload))
  }

  async function startConsumer() {
    if (!subscribeToTopic || !getKafkaConsumer) return
    try {
      consumer = await getKafkaConsumer(`cached-resource-${redisKey.replace(/:/g, '-')}`)
      await consumer.subscribe({ topic: subscribeToTopic, fromBeginning: false })
      await consumer.run({
        eachMessage: async ({ message }) => {
          try {
            const payload = JSON.parse(message.value.toString())
            if (payload != null) {
              await update(payload)
            } else {
              await invalidate()
            }
          } catch (err) {
            console.error(`[createCachedResource] Error processing ${subscribeToTopic}:`, err.message)
          }
        },
      })
    } catch (err) {
      console.warn(`[createCachedResource] Kafka unavailable for ${subscribeToTopic}, running without live invalidation:`, err.message)
    }
  }

  async function stopConsumer() {
    if (consumer) {
      try {
        await consumer.disconnect()
      } catch { }
      consumer = null
    }
  }

  return { get, invalidate, update, startConsumer, stopConsumer }
}

module.exports = { createCachedResource }