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
const internalRoutes = require('./routes/internal.routes')
const { sequelize } = require('./models')
const { setInternalApiKey, clampQueryLimits, runServiceMigrations } = require('@aerospace/shared-utils')
const { requestTimer, setupQueryLogger } = require('./middleware/performance')

// setInternalApiKey(config.internalApiKey)

const app = express()

app.use('/uploads', express.static(path.resolve(__dirname, '../../uploads')))

app.use(cors())
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }))
app.use(morgan('dev'))
app.use(express.json())
app.use(express.urlencoded({ extended: true }))
app.use(requestTimer)

app.get('/api-docs.json', (req, res) => res.json(swaggerSpec))
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(null, { swaggerUrl: '/api-docs.json' }))
app.use(clampQueryLimits)
app.use('/api', routes)
app.use('/internal', internalRoutes)

console.log(`Swagger paths: ${Object.keys(swaggerSpec.paths).length}`)

app.use(errorHandler)

async function start() {
  try {
    await sequelize.authenticate()
    console.log('PostgreSQL connected')
    setupQueryLogger()

    await runServiceMigrations(sequelize, 'auth-service', __dirname + '/../migrations')

    await sequelize.sync({ alter: true })
    console.log('Database synced')

    if (config.features?.multiLevelOrg === false) {
      const { plantService } = require('./services')
      const result = await plantService.backfillDefaultPlant()
      console.log(`Single-facility mode: default plant ${result.plant?.code || 'none'} (${result.backfilled} user assignment(s) backfilled)`)
    }

    app.listen(config.port, () => {
      console.log(`Auth service running on port ${config.port}`)
      console.log(`Swagger docs: http://localhost:${config.port}/api-docs`)
    })
  } catch (error) {
    console.error('Failed to start server:', error)
    process.exit(1)
  }
}

start()

module.exports = app
