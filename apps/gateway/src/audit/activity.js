const crypto = require('crypto')
const axios = require('axios')
const { verifyToken } = require('@aerospace/shared-utils')
const { config } = require('../config')

const BATCH_SIZE = 25
const FLUSH_INTERVAL_MS = 2000
const MAX_QUEUE = 500

let queue = []
let timer = null
let flushing = false

const SENSITIVE_QUERY_KEYS = /^(password|newPassword|currentPassword|passwordHash|token|accessToken|refreshToken|changeToken|otp|apiKey|secret)$/i

const SERVICE_MODULES = {
  materials: 'Materials',
  sales: 'Sales',
  engineering: 'Engineering',
  production: 'Production',
  maintenance: 'Maintenance',
  quality: 'Quality',
  settings: 'Settings',
  training: 'Training',
  notifications: 'Notifications',
  design: 'Design',
  files: 'Files',
  support: 'Support',
}

const AUTH_MODULES = [
  ['/auth/users', 'Users'],
  ['/auth/roles', 'Roles'],
  ['/auth/permissions', 'Permissions'],
  ['/auth/departments', 'Departments'],
  ['/auth/plants', 'Plants'],
  ['/auth/security', 'Security'],
  ['/auth/performance', 'Performance'],
  ['/auth/login-logs', 'Audit Logs'],
  ['/auth/activity-logs', 'Audit Logs'],
  ['/auth/admin', 'Administration'],
]

const SKIP_PATHS = [
  '/api/v1/health',
  '/api/v1/capabilities',
  '/api/v1/license',
  '/api/v1/lic',
  '/api/v1/mc',
  '/api/v1/auth/login',
  '/api/v1/auth/register',
  '/api/v1/auth/otp-send',
  '/api/v1/auth/otp-login',
  '/api/v1/auth/refresh-token',
  '/api/v1/auth/change-password',
]

function shouldAudit(req) {
  if (!req.originalUrl || !req.originalUrl.startsWith('/api/v1/')) return false
  if (req.method === 'OPTIONS' || req.method === 'HEAD') return false
  const path = req.originalUrl.split('?')[0]
  if (path.endsWith('/health')) return false
  if (path.startsWith('/api/v1/uploads')) return false
  return !SKIP_PATHS.some((prefix) => path === prefix || path.startsWith(`${prefix}/`))
}

function resolveService(path) {
  const rest = path.slice('/api/v1/'.length)
  return rest.split('/')[0] || 'unknown'
}

function resolveModule(service, path) {
  if (service === 'auth') {
    for (const [prefix, label] of AUTH_MODULES) {
      if (path === prefix || path.startsWith(`${prefix}/`)) return label
    }
    return 'Authentication'
  }
  return SERVICE_MODULES[service] || service.charAt(0).toUpperCase() + service.slice(1)
}

function resolveAction(method, path) {
  const p = path.toLowerCase()
  const segment = (name) => new RegExp(`/${name}(?:/|$)`).test(p)
  if (segment('download') || /\/[a-f0-9-]{36}\./i.test(p)) return 'DOWNLOAD'
  if (segment('export')) return 'EXPORT'
  if (segment('import')) return 'IMPORT'
  if (segment('upload')) return 'UPLOAD'
  if (segment('approve')) return 'APPROVE'
  if (segment('reject')) return 'REJECT'
  if (segment('close')) return 'CLOSE'
  if (segment('reopen')) return 'REOPEN'
  if (segment('login')) return 'LOGIN'
  if (segment('logout')) return 'LOGOUT'
  if (method === 'GET') return 'VIEW'
  if (method === 'POST') return 'CREATE'
  if (method === 'PUT' || method === 'PATCH') return 'UPDATE'
  if (method === 'DELETE') return 'DELETE'
  return 'OTHER'
}

function userFromRequest(req) {
  const header = req.headers.authorization
  if (!header || !/^Bearer\s+/i.test(header)) return null
  const token = header.replace(/^Bearer\s+/i, '').trim()
  try {
    const payload = verifyToken(token, config.jwt.secret)
    if (!payload || !payload.id) return null
    return {
      userId: payload.id,
      roleSlug: payload.roleSlug || null,
      departmentId: payload.departmentId || null,
      plantId: req.headers['x-plant-id'] || payload.primaryPlantId || null,
      sessionId: payload.sid || null,
    }
  } catch {
    return null
  }
}

function sanitizeQuery(req) {
  const query = req.query && typeof req.query === 'object' ? req.query : {}
  const output = {}
  for (const [key, value] of Object.entries(query)) {
    if (SENSITIVE_QUERY_KEYS.test(key)) continue
    if (value === undefined || value === null) continue
    output[key] = String(value).slice(0, 200)
  }
  return Object.keys(output).length ? output : null
}

function scheduleFlush() {
  if (timer || flushing || queue.length === 0) return
  timer = setTimeout(() => {
    timer = null
    flush()
  }, FLUSH_INTERVAL_MS)
  timer.unref?.()
}

async function flush() {
  if (flushing || queue.length === 0) return
  flushing = true
  const batch = queue.splice(0, BATCH_SIZE)
  try {
    await axios.post(
      `http://localhost:${config.authServicePort}/internal/activity-logs`,
      { events: batch },
      {
        headers: { 'X-API-Key': config.internalApiKey },
        timeout: 3000,
      }
    )
  } catch (error) {
    if (queue.length < MAX_QUEUE) {
      queue.unshift(...batch.slice(0, MAX_QUEUE - queue.length))
    }
    console.error('[activity-log] Failed to send activity logs:', error.message)
  } finally {
    flushing = false
    if (queue.length > 0) scheduleFlush()
  }
}

function record(event) {
  if (queue.length >= MAX_QUEUE) queue.shift()
  queue.push(event)
  if (queue.length >= BATCH_SIZE) flush()
  else scheduleFlush()
}

async function shutdown() {
  if (timer) {
    clearTimeout(timer)
    timer = null
  }
  while (queue.length > 0) {
    await flush()
  }
}

function activityAudit(req, res, next) {
  if (!shouldAudit(req)) return next()

  const startedAt = process.hrtime.bigint()
  const requestId = crypto.randomUUID()
  res.setHeader('X-Request-Id', requestId)

  res.on('finish', () => {
    const path = req.originalUrl.split('?')[0]
    const service = resolveService(path)
    const user = userFromRequest(req)
    const statusCode = res.statusCode
    const durationMs = Number((process.hrtime.bigint() - startedAt) / 1000000n)
    const query = sanitizeQuery(req)

    record({
      userId: user?.userId || null,
      roleSlug: user?.roleSlug || null,
      departmentId: user?.departmentId || null,
      plantId: user?.plantId || null,
      service,
      module: resolveModule(service, path),
      action: resolveAction(req.method, path),
      method: req.method,
      path,
      statusCode,
      success: statusCode < 400,
      durationMs,
      ipAddress: req.ip || req.socket?.remoteAddress || null,
      userAgent: req.get('user-agent') || null,
      sessionId: user?.sessionId || null,
      requestId,
      details: query ? { query } : null,
    })
  })

  next()
}

module.exports = { activityAudit, flush, shutdown }
