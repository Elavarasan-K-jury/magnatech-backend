const cors = require('cors')
const express = require('express')
const path = require('path')
const helmet = require('helmet')
const morgan = require('morgan')
const swaggerUi = require('swagger-ui-express')
const { config } = require('./config')
const { errorHandler } = require('./middleware')
const { swaggerSpec } = require('./utils/swagger')
const routes = require('./routes')
const { sequelize } = require('./models')
const { setInternalApiKey, configurePermissionMiddleware, clampQueryLimits, runServiceMigrations } = require('@aerospace/shared-utils')

setInternalApiKey(config.internalApiKey)
configurePermissionMiddleware(config.jwt.secret, `${process.env.AUTH_SERVICE_URL || 'http://localhost:4001'}`)

const app = express()

const uploadsDir = path.resolve(__dirname, '../uploads')
app.use('/uploads', express.static(uploadsDir))
app.use('/files', express.static(uploadsDir))

app.use(cors())
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }))
app.use(morgan('dev'))
app.use(express.json())
app.use(express.urlencoded({ extended: true }))

app.get('/api-docs.json', (req, res) => res.json(swaggerSpec))
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(null, { swaggerUrl: '/api-docs.json' }))
app.use(clampQueryLimits)
app.use('/api', routes)

console.log(`Swagger paths: ${Object.keys(swaggerSpec.paths).length}`)

app.use(errorHandler)

async function start() {
  try {
    await sequelize.authenticate()
    console.log('PostgreSQL connected')

    await runServiceMigrations(sequelize, 'file-service', __dirname + '/../../migrations')

    await sequelize.sync({ alter: true })
    console.log('Database synced')

    const { activeConfigResource } = require('./services/storage/activeConfig')

    await activeConfigResource.startConsumer()
    console.log('Storage config Kafka consumer started')

    const record = await activeConfigResource.get()
    if (record) {
      console.log(`Storage config cache warmed: provider=${record.provider}`)
    } else {
      console.log('No active storage configuration found')
    }

    app.listen(config.port, () => {
      console.log(`File service running on port ${config.port}`)
      console.log(`Swagger docs: http://localhost:${config.port}/api-docs`)
    })
  } catch (error) {
    console.error('Failed to start server:', error)
    process.exit(1)
  }
}

start()

module.exports = app