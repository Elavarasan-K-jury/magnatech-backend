const { config } = require('../../config')
const { createCachedResource, callInternalApi } = require('@aerospace/shared-utils')

const authBaseUrl = `${process.env.AUTH_SERVICE_URL || 'http://localhost:4001'}`

const activeConfigResource = createCachedResource({
  redisKey: 'storage:config:active',
  fetchFn: async () => {
    const result = await callInternalApi(`${authBaseUrl}/internal/storage-config/active`)
    return result.data || null
  },
  subscribeToTopic: 'storage-config-updated',
  getKafkaConsumer: async (groupId) => {
    const { Kafka } = require('kafkajs')
    const kafka = new Kafka({
      clientId: config.kafka.clientId,
      brokers: [config.kafka.broker],
      retry: { retries: 2, initialRetryTime: 100 },
    })
    const consumer = kafka.consumer({ groupId })
    await consumer.connect()
    return consumer
  },
})

module.exports = { activeConfigResource }