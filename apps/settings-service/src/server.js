const cors = require('cors')
const express = require('express')
const helmet = require('helmet')
const morgan = require('morgan')
const swaggerUi = require('swagger-ui-express')
const { config } = require('./config')
const { errorHandler } = require('./middleware')
const { swaggerSpec } = require('./utils/swagger')
const routes = require('./routes')
const { sequelize } = require('./models')
const { configurePermissionMiddleware, setInternalApiKey, clampQueryLimits, runServiceMigrations } = require('@aerospace/shared-utils')

setInternalApiKey(config.internalApiKey)
configurePermissionMiddleware(config.jwt.secret, process.env.AUTH_SERVICE_URL || 'http://localhost:4001')

const app = express()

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

    await runServiceMigrations(sequelize, 'settings-service', __dirname + '/../../migrations')

    await sequelize.sync({ alter: true })
    console.log('Database synced')

    app.listen(config.port, () => {
      console.log(`Settings service running on port ${config.port}`)
      console.log(`Swagger docs: http://localhost:${config.port}/api-docs`)
    })

    const { purgeExpiredWipes } = require('./services/dataWipe.service')
    purgeExpiredWipes().catch((e) => console.error('[dataWipe] boot purge failed:', e.message))
    setInterval(() => purgeExpiredWipes().catch((e) => console.error('[dataWipe] scheduled purge failed:', e.message)), 12 * 60 * 60 * 1000)

    const { runDueBackup } = require('./services/backup.service')
    const HOUR = 60 * 60 * 1000
    setTimeout(() => runDueBackup().catch((e) => console.error('[backup] boot check failed:', e.message)), 15 * 1000)
    setInterval(() => runDueBackup().catch((e) => console.error('[backup] scheduled run failed:', e.message)), HOUR)
  } catch (error) {
    console.error('Failed to start server:', error)
    process.exit(1)
  }
}

start()

module.exports = app