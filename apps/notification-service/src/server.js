const cors = require('cors')
const express = require('express')
const helmet = require('helmet')
const morgan = require('morgan')
const { config } = require('./config')
const { errorHandler } = require('./middleware')
const routes = require('./routes')
const { sequelize, NotificationPreference } = require('./models')
const { setInternalApiKey, configurePermissionMiddleware, clampQueryLimits, runServiceMigrations } = require('@aerospace/shared-utils')
const { startConsumer } = require('./services/kafkaConsumer')

setInternalApiKey(config.internalApiKey)
configurePermissionMiddleware(config.jwt.secret, process.env.AUTH_SERVICE_URL || 'http://localhost:4001')

const app = express()

app.use(cors())
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }))
app.use(morgan('dev'))
app.use(express.json({ limit: '2mb' })) // support attachments carry inline data-URL screenshots
app.use(express.urlencoded({ extended: true }))

app.get('/api/health', (_req, res) => res.json({ status: 'ok', service: 'notification-service' }))
app.use(clampQueryLimits)
app.use('/api', routes)
app.use(errorHandler)

const DEFAULT_PREFERENCES = [
  // Auth
  { eventKey: 'user_created', label: 'User Created', category: 'Auth', description: 'When a new user account is created', isEnabled: true, recipients: [] },
  { eventKey: 'user_updated', label: 'User Updated', category: 'Auth', description: 'When a user profile is updated', isEnabled: false, recipients: [] },

  // Sales
  { eventKey: 'quotation_sent', label: 'Quotation Sent', category: 'Sales', description: 'When a quotation is created and sent to a customer', isEnabled: true, recipients: [] },
  { eventKey: 'customer_order_created', label: 'Customer Order Created', category: 'Sales', description: 'When a new customer order is received', isEnabled: true, recipients: [] },
  { eventKey: 'work_order_created', label: 'Work Order Created', category: 'Sales', description: 'When a work order is created from a customer order', isEnabled: true, recipients: [] },
  { eventKey: 'sale_invoice_created', label: 'Sale Invoice Created', category: 'Sales', description: 'When a sale invoice is generated', isEnabled: true, recipients: [] },

  // Material
  { eventKey: 'supplier_created', label: 'Supplier Added', category: 'Material', description: 'When a new supplier is added to the system', isEnabled: true, recipients: [] },
  { eventKey: 'purchase_order_created', label: 'Purchase Order Created', category: 'Material', description: 'When a purchase order is created', isEnabled: true, recipients: [] },
  { eventKey: 'purchase_order_approved', label: 'Purchase Order Approved', category: 'Material', description: 'When a purchase order is approved', isEnabled: true, recipients: [] },
  { eventKey: 'batch_completed', label: 'Batch Completed', category: 'Material', description: 'When a material batch is closed/completed', isEnabled: true, recipients: [] },

  // Engineering
  { eventKey: 'product_created', label: 'Product Created', category: 'Engineering', description: 'When a new product is added', isEnabled: true, recipients: [] },
  { eventKey: 'ecn_created', label: 'ECN Created', category: 'Engineering', description: 'When an Engineering Change Note is raised', isEnabled: true, recipients: [] },
  { eventKey: 'ecn_approved', label: 'ECN Approved', category: 'Engineering', description: 'When an ECN is approved', isEnabled: true, recipients: [] },

  // Production
  { eventKey: 'route_card_created', label: 'Route Card Created', category: 'Production', description: 'When a route card is created for a batch', isEnabled: true, recipients: [] },

  // Maintenance
  { eventKey: 'planned_maintenance_created', label: 'Planned Maintenance Created', category: 'Maintenance', description: 'When a planned maintenance schedule is created', isEnabled: true, recipients: [] },

  // Training
  { eventKey: 'training_assigned', label: 'Training Assigned', category: 'Training', description: 'When a training is assigned to an employee', isEnabled: true, recipients: [] },

  // Quality
  { eventKey: 'ncr_created', label: 'NCR Created', category: 'Quality', description: 'When a Non-Conformance Report is raised', isEnabled: true, recipients: [] },
  { eventKey: 'eight_d_created', label: '8D Report Created', category: 'Quality', description: 'When an 8D report is created for defect resolution', isEnabled: true, recipients: [] },
  { eventKey: 'fai_submitted', label: 'FAI Submitted', category: 'Quality', description: 'When a First Article Inspection report is submitted', isEnabled: true, recipients: [] },
  { eventKey: 'calibration_due', label: 'Calibration Due', category: 'Quality', description: 'When an instrument calibration is due', isEnabled: true, recipients: [] },
  { eventKey: 'customer_complaint_created', label: 'Customer Complaint', category: 'Quality', description: 'When a customer complaint is raised', isEnabled: true, recipients: [] },
]

async function seedDefaults() {
  for (const pref of DEFAULT_PREFERENCES) {
    const existing = await NotificationPreference.findOne({ where: { eventKey: pref.eventKey } })
    if (!existing) {
      await NotificationPreference.create(pref)
    }
  }
}

async function start() {
  try {
    await sequelize.authenticate()
    console.log('PostgreSQL connected')

    await runServiceMigrations(sequelize, 'notification-service', __dirname + '/../../migrations')

    await sequelize.sync({ alter: true })
    console.log('Database synced')

    await seedDefaults()
    console.log('Default notification preferences seeded')

    startConsumer()

    app.listen(config.port, () => {
      console.log(`Notification service running on port ${config.port}`)
    })
  } catch (error) {
    console.error('Failed to start server:', error)
    process.exit(1)
  }
}

start()

module.exports = app
