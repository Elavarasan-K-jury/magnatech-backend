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
const { setInternalApiKey, configurePermissionMiddleware } = require('@aerospace/shared-utils')

setInternalApiKey(config.internalApiKey)
configurePermissionMiddleware(config.jwt.secret, `http://localhost:${config.port}`)

const app = express()

app.use(cors())
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }))
app.use(morgan('dev'))
app.use(express.json())
app.use(express.urlencoded({ extended: true }))

app.get('/api-docs.json', (req, res) => res.json(swaggerSpec))
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(null, { swaggerUrl: '/api-docs.json' }))
app.use('/api', routes)

console.log(`Swagger paths: ${Object.keys(swaggerSpec.paths).length}`)

app.use(errorHandler)

async function start() {
  try {
    await sequelize.authenticate()
    console.log('PostgreSQL connected')

    // Sync tables in small batches to avoid max_locks_per_transaction error
    const models = Object.values(sequelize.models)
    const batchSize = 5
    for (let i = 0; i < models.length; i += batchSize) {
      const batch = models.slice(i, i + batchSize)
      await Promise.all(batch.map(m => m.sync({ alter: true })))
      console.log(`Synced batch ${Math.floor(i / batchSize) + 1}/${Math.ceil(models.length / batchSize)}`)
    }
    console.log('Database synced')

    app.listen(config.port, () => {
      console.log(`Quality service running on port ${config.port}`)
      console.log(`Swagger docs: http://localhost:${config.port}/api-docs`)
    })
  } catch (error) {
    console.error('Failed to start server:', error)
    process.exit(1)
  }
}

start()

module.exports = app
