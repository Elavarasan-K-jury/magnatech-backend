'use strict'

/**
 * Kafka Producer — shared across all services
 *
 * Lazy-initialized singleton producer.
 * Gracefully degrades if Kafka is unavailable (logs warning, does not crash).
 */

let kafka = null
let producer = null
let connected = false

function getKafkaConfig() {
  return {
    clientId: process.env.KAFKA_CLIENT_ID || 'aerospace-erp',
    brokers: (process.env.KAFKA_BROKER || 'localhost:9092').split(','),
  }
}

async function getProducer() {
  if (producer && connected) return producer

  try {
    const { Kafka } = require('kafkajs')
    const cfg = getKafkaConfig()

    if (!kafka) {
      kafka = new Kafka({
        clientId: cfg.clientId,
        brokers: cfg.brokers,
        retry: { retries: 3, initialRetryTime: 200, maxRetryTime: 2000 },
        connectionTimeout: 5000,
        requestTimeout: 10000,
      })
    }

    producer = kafka.producer({ allowAutoTopicCreation: true })
    await producer.connect()
    connected = true
    console.log('[Kafka] Producer connected to', cfg.brokers.join(','))
    return producer
  } catch (err) {
    connected = false
    console.warn('[Kafka] Producer connection failed:', err.message)
    return null
  }
}

/**
 * Emit an event to a Kafka topic.
 * Gracefully handles connection failures — never crashes the service.
 *
 * @param {string} topic - Kafka topic name
 * @param {object} event - Event payload (will be JSON-serialized)
 * @returns {boolean} true if sent, false if failed
 */
async function emitEvent(topic, event) {
  try {
    const prod = await getProducer()
    if (!prod) return false

    await prod.send({
      topic,
      messages: [{ value: JSON.stringify(event), timestamp: Date.now() }],
    })
    return true
  } catch (err) {
    console.warn(`[Kafka] emitEvent failed for topic "${topic}":`, err.message)
    return false
  }
}

/**
 * Create a Kafka consumer for a given group ID.
 *
 * @param {string} groupId - Consumer group ID
 * @returns {object} KafkaJS consumer instance
 */
async function createConsumer(groupId) {
  const { Kafka } = require('kafkajs')
  const cfg = getKafkaConfig()
  const k = new Kafka({
    clientId: cfg.clientId + '-' + groupId,
    brokers: cfg.brokers,
    retry: { retries: 3, initialRetryTime: 200 },
    connectionTimeout: 5000,
  })
  const consumer = k.consumer({ groupId })
  await consumer.connect()
  return consumer
}

/**
 * Disconnect the producer gracefully.
 */
async function disconnectProducer() {
  if (producer) {
    try { await producer.disconnect() } catch {}
    producer = null
    connected = false
  }
}

module.exports = {
  emitEvent,
  getProducer,
  createConsumer,
  disconnectProducer,
}
