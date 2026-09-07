'use strict'

const { sendNotification } = require('../services/emailService')

const EVENT_MAP = {
  // Auth
  'auth.user.created': 'user_created',
  'auth.user.updated': 'user_updated',

  // Sales
  'quotation.created': 'quotation_sent',
  'customer_order.created': 'customer_order_created',
  'work_order.created': 'work_order_created',
  'sale_invoice.created': 'sale_invoice_created',

  // Material
  'supplier.created': 'supplier_created',
  'purchase_order.created': 'purchase_order_created',
  'purchase_order.approved': 'purchase_order_approved',
  'batch.completed': 'batch_completed',

  // Engineering
  'product.created': 'product_created',
  'ecn.created': 'ecn_created',
  'ecn.approved': 'ecn_approved',

  // Production
  'route_card.created': 'route_card_created',

  // Maintenance
  'planned_maintenance.created': 'planned_maintenance_created',

  // Training
  'training.assigned': 'training_assigned',

  // Quality
  'quality.ncr.created': 'ncr_created',
  'quality.ncr.status_changed': 'ncr_created',
  'quality.8d.created': 'eight_d_created',
  'quality.8d.status_changed': 'eight_d_created',
  'quality.fai.created': 'fai_submitted',
  'quality.fai.status_changed': 'fai_submitted',
  'quality.customer_complaint.created': 'customer_complaint_created',
  'calibration.due': 'calibration_due',
}

const NOTIFICATION_TOPICS = Object.keys(EVENT_MAP)

async function startConsumer() {
  try {
    const { Kafka } = require('kafkajs')
    const broker = process.env.KAFKA_BROKER || 'localhost:9092'
    const clientId = process.env.KAFKA_CLIENT_ID || 'aerospace-erp'

    const kafka = new Kafka({
      clientId: clientId + '-notification-consumer',
      brokers: broker.split(','),
      retry: { retries: 3, initialRetryTime: 200 },
      connectionTimeout: 5000,
    })

    const consumer = kafka.consumer({ groupId: 'notification-service-group' })
    await consumer.connect()
    console.log('[Notification] Kafka consumer connected')

    await consumer.subscribe({ topics: NOTIFICATION_TOPICS, fromBeginning: false })

    await consumer.run({
      eachMessage: async ({ topic, message }) => {
        try {
          const event = JSON.parse(message.value.toString())
          const eventKey = EVENT_MAP[topic]
          if (!eventKey) return

          console.log(`[Notification] Received ${topic}, processing as ${eventKey}`)
          await sendNotification(eventKey, event.data || event)
        } catch (err) {
          console.warn(`[Notification] Failed to process message on ${topic}:`, err.message)
        }
      },
    })

    return consumer
  } catch (err) {
    console.warn('[Notification] Kafka consumer failed to start:', err.message)
    console.log('[Notification] Will operate in HTTP-only mode (no event-driven notifications)')
    return null
  }
}

module.exports = { startConsumer, EVENT_MAP, NOTIFICATION_TOPICS }
