const { Kafka } = require('kafkajs')
const { config } = require('../config')

const kafka = new Kafka({
  clientId: config.kafka.clientId + '-material',
  brokers: [config.kafka.broker],
})

async function publishEvent(topic, message) {
  const producer = kafka.producer()
  await producer.connect()
  await producer.send({ topic, messages: [{ value: JSON.stringify(message) }] })
  await producer.disconnect()
}

module.exports = { kafka, publishEvent }
