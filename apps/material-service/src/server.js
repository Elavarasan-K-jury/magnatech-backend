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
const { setInternalApiKey, configurePermissionMiddleware, clampQueryLimits, runServiceMigrations } = require('@aerospace/shared-utils')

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

async function ensureMrUniqueIndex() {
  try {
    await sequelize.query(`
      DELETE FROM material_requirements a
      USING material_requirements b
      WHERE a.deleted_at IS NULL
        AND b.deleted_at IS NULL
        AND a.mr_number IS NOT NULL
        AND a.plant_id = b.plant_id
        AND a.mr_number = b.mr_number
        AND a.component_part_no = b.component_part_no
        AND a.ctid > b.ctid
    `)
    await sequelize.query(`
      CREATE UNIQUE INDEX IF NOT EXISTS "uq_mr_component"
      ON "material_requirements" ("plant_id", "mr_number", "component_part_no")
      WHERE "mr_number" IS NOT NULL
    `)
    console.log('uq_mr_component index ready')
  } catch (err) {
    console.warn('uq_mr_component index skipped (non-fatal):', err?.message || err)
  }
}

async function start() {
  try {
    await sequelize.authenticate()
    console.log('PostgreSQL connected')

    await runServiceMigrations(sequelize, 'material-service', __dirname + '/../../migrations')

    try {
      await sequelize.sync({ alter: true })
      console.log('Database synced')
    } catch (err) {
      console.error('Database sync failed (continuing):', err?.message || err)
    }

    await ensureMrUniqueIndex()

    app.listen(config.port, () => {
      console.log(`Material service running on port ${config.port}`)
      console.log(`Swagger docs: http://localhost:${config.port}/api-docs`)
    })
  } catch (error) {
    console.error('Failed to start server:', error)
    process.exit(1)
  }
}

start()

module.exports = app
