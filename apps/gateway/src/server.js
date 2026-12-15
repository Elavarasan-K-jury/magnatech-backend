const cors = require('cors')
const express = require('express')
const helmet = require('helmet')
const morgan = require('morgan')
const swaggerUi = require('swagger-ui-express')
const { createProxyMiddleware } = require('http-proxy-middleware')
const rateLimit = require('express-rate-limit')
const { RedisStore } = require('rate-limit-redis')
const { config } = require('./config')
const { errorHandler } = require('./middleware')
const { buildMergedSpec } = require('./utils/swagger')
const { getRedisClient } = require('@aerospace/shared-utils')
const activityAudit = require('./audit/activity')

const app = express()

app.set('trust proxy', 1)

app.use(cors())
app.use(helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' },
  contentSecurityPolicy: false,
  frameguard: false,
}))
app.use(morgan('dev'))

const redisClient = getRedisClient(config.redis?.url)

const rateLimitEnabled = process.env.RATE_LIMIT_ENABLED !== undefined
  ? process.env.RATE_LIMIT_ENABLED.toLowerCase() === 'true'
  : process.env.NODE_ENV === 'production'

const redisStore = () => new RedisStore({ sendCommand: (...args) => redisClient.call(...args) })
const passThrough = (_req, _res, next) => next()
const limiter = (enabled, options) => enabled
  ? rateLimit({
      standardHeaders: 'draft-7',
      legacyHeaders: false,
      validate: false,
      store: redisStore(),
      ...options,
    })
  : passThrough

const generalLimiter = limiter(rateLimitEnabled, {
  windowMs: 15 * 60 * 1000,
  limit: parseInt(process.env.RATE_LIMIT_GENERAL || '600', 10),
  message: { success: false, message: 'Too many requests — please try again later.' },
})

// Credential endpoints only. Successful requests are not counted so normal
// users cannot lock themselves out by logging in.
const authLimiter = limiter(rateLimitEnabled, {
  windowMs: 10 * 60 * 1000,
  limit: parseInt(process.env.RATE_LIMIT_AUTH || '5', 10),
  skipSuccessfulRequests: true,
  message: { success: false, message: 'Too many attempts — please try again later.' },
})

const otpSendLimiter = limiter(rateLimitEnabled, {
  windowMs: 15 * 60 * 1000,
  limit: parseInt(process.env.RATE_LIMIT_OTP_SEND || '5', 10),
  message: { success: false, message: 'Too many OTP requests — please try again later.' },
})

const refreshLimiter = limiter(rateLimitEnabled, {
  windowMs: 10 * 60 * 1000,
  limit: parseInt(process.env.RATE_LIMIT_REFRESH || '60', 10),
  message: { success: false, message: 'Too many token refreshes — please try again later.' },
})

app.use('/api', generalLimiter)
app.use('/api/v1/auth/login', authLimiter)
app.use('/api/v1/auth/register', authLimiter)
app.use('/api/v1/auth/otp-login', authLimiter)
app.use('/api/v1/auth/change-password', authLimiter)
app.use('/api/v1/auth/otp-send', otpSendLimiter)
app.use('/api/v1/auth/refresh-token', refreshLimiter)

// ---------------------------------------------------------------------------
// Licence guard (licence.md) — exempt routes + middleware in front of every
// proxy. Disabled mode = no-op. Status is mounted AFTER the middleware on
// purpose: it then traverses it and reports `enforced` from the mount proof
// (GAP-1), so commenting out `app.use(licence.middleware)` shows up as
// `enforced:false` on /license/status instead of staying silently green.
const licence = require('./license').init()
// Route-level JSON parsing only (global express.json would swallow proxy bodies).
app.post('/api/v1/license/renew-link', express.json({ limit: '16kb' }), licence.renewLinkHandler)
app.get('/metrics', licence.metricsHandler)
// Deployment capabilities are public and independent of the licence state:
// the SPA needs them before it can decide which navigation/UI to render.
app.get('/api/v1/capabilities', (_req, res) => {
  res.set('Cache-Control', 'no-store')
  res.json({
    success: true,
    data: {
      multiLevelOrg: config.features?.multiLevelOrg !== false,
    },
  })
})
app.use(licence.middleware)
app.get('/api/v1/license/status', licence.statusHandler)
app.use(activityAudit.activityAudit)

const flushLicence = () => {
  try {
    licence.shutdown()
  } catch (_) { /* ignore */ }
}
const shutdown = async () => {
  flushLicence()
  try {
    await activityAudit.shutdown()
  } catch (_) { /* ignore */ }
  process.exit(0)
}
process.on('SIGTERM', () => { shutdown() })
process.on('SIGINT', () => { shutdown() })
// ---------------------------------------------------------------------------

function pathStartsWith(prefix) {
  return path => path === prefix || path.startsWith(prefix + '/')
}

const AUTH_PREFIX = '/api/v1/auth'
const FILES_PREFIX = '/api/v1/files'
const UPLOADS_PREFIX = '/api/v1/uploads'
const MATERIAL_PREFIX = '/api/v1/materials'
const SALES_PREFIX = '/api/v1/sales'
const fileServiceTarget = `http://localhost:${config.fileServicePort}`
const materialServiceTarget = `http://localhost:${config.materialServicePort}`
const salesServiceTarget = `http://localhost:${config.salesServicePort}`
const ENGINEERING_PREFIX = '/api/v1/engineering'
const PRODUCTION_PREFIX = '/api/v1/production'
const MAINTENANCE_PREFIX = '/api/v1/maintenance'
const QUALITY_PREFIX = '/api/v1/quality'
const SETTINGS_PREFIX = '/api/v1/settings'
const TRAINING_PREFIX = '/api/v1/training'
const NOTIFICATION_PREFIX = '/api/v1/notifications'
const DESIGN_PREFIX = '/api/v1/design'
const SUPPORT_PREFIX = '/api/v1/support'
// Frontend direct-check namespace (licenseStore.ts MC_CHECK_PATH) — kept
// separate from /api/v1/mc because it is public and rate-limited on MC.
const LIC_PREFIX = '/api/v1/lic'
const engineeringServiceTarget = `http://localhost:${config.engineeringServicePort}`
const productionServiceTarget = `http://localhost:${config.productionServicePort}`
const maintenanceServiceTarget = `http://localhost:${config.maintenanceServicePort}`
const qualityServiceTarget = `http://localhost:${config.qualityServicePort}`
const settingsServiceTarget = `http://localhost:${config.settingsServicePort}`
const trainingServiceTarget = `http://localhost:${config.trainingServicePort}`
const notificationServiceTarget = `http://localhost:${config.notificationServicePort}`
const designServiceTarget = `http://localhost:${config.designServicePort}`

// Master Controller itself — portal auth/billing + public payment links
// (Milestone N). Target = first entry of the same ordered list the licence
// client fails over against, so both features point at the same MC.
const MC_PREFIX = '/api/v1/mc'
const mcTarget = (config.licenseGuard?.urls && config.licenseGuard.urls[0]) || 'http://localhost:8001'

const proxyRoutes = [
  {
    prefix: AUTH_PREFIX,
    target: `http://localhost:${config.authServicePort}`,
    pathRewrite(path) {
      const rest = path.slice(AUTH_PREFIX.length)
      if (rest === '/health') return '/api/health'
      if (rest.startsWith('/roles')) return '/api/roles' + rest.slice('/roles'.length)
      if (rest.startsWith('/permissions')) return '/api/permissions' + rest.slice('/permissions'.length)
      if (rest.startsWith('/departments')) return '/api/departments' + rest.slice('/departments'.length)
      if (rest.startsWith('/users')) return '/api/users' + rest.slice('/users'.length)
      if (rest.startsWith('/plants')) return '/api/plants' + rest.slice('/plants'.length)
      if (rest.startsWith('/admin')) return '/api/admin' + rest.slice('/admin'.length)
      if (rest.startsWith('/security')) return '/api/security' + rest.slice('/security'.length)
      if (rest.startsWith('/performance')) return '/api/performance' + rest.slice('/performance'.length)
      return '/api/auth' + rest
    },
  },
  {
    prefix: FILES_PREFIX,
    target: fileServiceTarget,
    pathRewrite(path, req) {
      const rest = path.slice(FILES_PREFIX.length)
      if (rest === '/health') return '/api/health'
      if (req.method === 'GET' && /\/[a-f0-9-]{36}\./i.test(path)) {
        return '/files' + rest
      }
      return '/api/files' + rest
    },
  },
  {
    prefix: UPLOADS_PREFIX,
    target: fileServiceTarget,
    pathRewrite(path) {
      return '/uploads' + path.slice(UPLOADS_PREFIX.length)
    },
  },
  {
    prefix: MATERIAL_PREFIX,
    target: materialServiceTarget,
    pathRewrite(path) {
      const rest = path.slice(MATERIAL_PREFIX.length)
      if (rest === '/health') return '/api/health'
      return '/api' + rest
    },
  },
  {
    prefix: SALES_PREFIX,
    target: salesServiceTarget,
    pathRewrite(path) {
      const rest = path.slice(SALES_PREFIX.length)
      if (rest === '/health') return '/api/health'
      return '/api' + rest
    },
  },
  {
    prefix: ENGINEERING_PREFIX,
    target: engineeringServiceTarget,
    pathRewrite(path) {
      const rest = path.slice(ENGINEERING_PREFIX.length)
      if (rest === '/health') return '/api/health'
      return '/api' + rest
    },
  },
  {
    prefix: PRODUCTION_PREFIX,
    target: productionServiceTarget,
    pathRewrite(path) {
      const rest = path.slice(PRODUCTION_PREFIX.length)
      if (rest === '/health') return '/api/health'
      return '/api' + rest
    },
  },
  {
    prefix: MAINTENANCE_PREFIX,
    target: maintenanceServiceTarget,
    pathRewrite(path) {
      const rest = path.slice(MAINTENANCE_PREFIX.length)
      if (rest === '/health') return '/api/health'
      return '/api' + rest
    },
  },
  {
    prefix: QUALITY_PREFIX,
    target: qualityServiceTarget,
    pathRewrite(path) {
      const rest = path.slice(QUALITY_PREFIX.length)
      if (rest === '/health') return '/api/health'
      return '/api' + rest
    },
  },
  {
    prefix: SETTINGS_PREFIX,
    target: settingsServiceTarget,
    pathRewrite(path) {
      const rest = path.slice(SETTINGS_PREFIX.length)
      if (rest === '/health') return '/api/health'
      return '/api' + rest
    },
  },
  {
    prefix: TRAINING_PREFIX,
    target: trainingServiceTarget,
    pathRewrite(path) {
      const rest = path.slice(TRAINING_PREFIX.length)
      if (rest === '/health') return '/api/health'
      return '/api' + rest
    },
  },
  {
    prefix: NOTIFICATION_PREFIX,
    target: notificationServiceTarget,
    pathRewrite(path) {
      const rest = path.slice(NOTIFICATION_PREFIX.length)
      if (rest === '/health') return '/api/health'
      return '/api' + rest
    },
  },
  {
    prefix: DESIGN_PREFIX,
    target: designServiceTarget,
    pathRewrite(path) {
      const rest = path.slice(DESIGN_PREFIX.length)
      if (rest === '/health') return '/api/health'
      return '/api' + rest
    },
  },
  {
    // Support tickets: frontend → gateway → notification-service → MC (device auth)
    prefix: SUPPORT_PREFIX,
    target: notificationServiceTarget,
    pathRewrite(path) {
      const rest = path.slice(SUPPORT_PREFIX.length)
      // notification-service mounts support.routes at /api/support/*
      return '/api/support' + rest
    },
  },
  {
    prefix: MC_PREFIX,
    target: mcTarget,
    pathRewrite(path) {
      return '/api' + path.slice(MC_PREFIX.length)
    },
    on: {
      // MC pins its refresh cookie to Path=/api/auth; through this proxy the
      // browser must replay it under /api/v1/mc/auth instead (Milestone N).
      proxyRes: (proxyRes) => {
        const cookies = proxyRes.headers['set-cookie']
        if (cookies) {
          proxyRes.headers['set-cookie'] = cookies.map((c) =>
            c.replace(/Path=\/api\/auth(?=[;&\s]|$)/i, 'Path=/api/v1/mc/auth')
          )
        }
      },
    },
  },
  {
    // Direct licence truth for one installation (frontend tamper guard):
    // /api/v1/lic/public-status|report → MC /api/license/public-status|report
    prefix: LIC_PREFIX,
    target: mcTarget,
    pathRewrite(path) {
      return '/api/license' + path.slice(LIC_PREFIX.length)
    },
  },
]

for (const route of proxyRoutes) {
  app.use(
    createProxyMiddleware({
      target: route.target,
      changeOrigin: true,
      pathFilter: pathStartsWith(route.prefix),
      pathRewrite: route.pathRewrite,
      on: {
        ...route.on,
        error: (err, _req, res) => {
          if (res && !res.headersSent && typeof res.writeHead === 'function') {
            res.writeHead(503, { 'Content-Type': 'application/json' })
            res.end(JSON.stringify({
              success: false,
              message: 'Service is temporarily unavailable. Please try again shortly.',
            }))
          }
        },
      },
    })
  )
}

app.get('/api/v1/health', async (_req, res) => {
  const axios = require('axios')
  const checks = await Promise.all(
    proxyRoutes.map(async (r) => {
      try {
        const resp = await axios.get(`${r.target}/api/health`, { timeout: 3000 })
        return { service: r.prefix.replace('/', ''), status: 'up', code: resp.status }
      } catch {
        return { service: r.prefix.replace('/', ''), status: 'down', code: null }
      }
    })
  )
  const allUp = checks.every(c => c.status === 'up')
  // Licence section (licence.md §7c) — memory peek only, never triggers I/O.
  let licence = { enforced: false }
  try {
    const { config: cfg } = require('./config')
    if (cfg.licenseGuard && cfg.licenseGuard.active) {
      const entry = require('./license/store').peek()
      licence = {
        enforced: true,
        state: entry ? (entry.rejected ? 'locked' : 'cached') : 'warming',
        lastRefreshAt: entry ? new Date(entry.fetchedAt).toISOString() : null,
      }
    }
  } catch (_) { /* guard module issue must not fail health */ }
  res.status(allUp ? 200 : 503).json({ status: allUp ? 'ok' : 'degraded', gateway: 'up', licence, checks })
})

async function start() {
  try {
    const swaggerServices = [
      { name: 'auth-service', port: config.authServicePort },
      { name: 'file-service', port: config.fileServicePort },
      { name: 'material-service', port: config.materialServicePort },
      { name: 'sales-service', port: config.salesServicePort },
      { name: 'engineering-service', port: config.engineeringServicePort },
      { name: 'production-service', port: config.productionServicePort },
      { name: 'maintenance-service', port: config.maintenanceServicePort },
      { name: 'quality-service', port: config.qualityServicePort },
      { name: 'training-service', port: config.trainingServicePort },
      { name: 'notification-service', port: config.notificationServicePort },
      { name: 'design-service', port: config.designServicePort },
    ]

    const mergedSpec = await buildMergedSpec(swaggerServices, config.port)

    app.get('/api-docs.json', (_req, res) => res.json(mergedSpec))
    app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(null, { swaggerUrl: '/api-docs.json' }))

    console.log(`Merged API docs with ${Object.keys(mergedSpec.paths).length} paths`)

    app.use(errorHandler)

    app.listen(config.port, '0.0.0.0', () => {
      console.log(`Gateway running on port ${config.port}`)
      console.log(`Combined Swagger docs: http://localhost:${config.port}/api-docs`)
      console.log(`Proxied services: ${proxyRoutes.map(r => `${r.prefix}→${r.target}`).join(', ')}`)
    })
  } catch (error) {
    console.error('Failed to start gateway:', error)
    process.exit(1)
  }
}

start()

module.exports = app
