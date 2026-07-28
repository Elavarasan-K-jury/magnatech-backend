const { Kafka } = require('kafkajs')
const { config } = require('../config')

const kafka = new Kafka({
  clientId: config.kafka.clientId,
  brokers: [config.kafka.broker],
})

let producer = null

async function getProducer() {
  if (!producer) {
    producer = kafka.producer()
    await producer.connect()
  }
  return producer
}

async function createConsumer(groupId) {
  const consumer = kafka.consumer({ groupId })
  await consumer.connect()
  return consumer
}

async function emitEvent(topic, event) {
  const prod = await getProducer()
  await prod.send({ topic, messages: [{ value: JSON.stringify(event) }] })
}

const TOPICS = {
  USER_CREATED: 'auth.user.created',
  USER_UPDATED: 'auth.user.updated',
  ROLE_CHANGED: 'auth.role.changed',
  STORAGE_CONFIG_UPDATED: 'storage-config-updated',
}

module.exports = { getProducer, createConsumer, emitEvent, TOPICS }
