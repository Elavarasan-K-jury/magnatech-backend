'use strict'

/**
 * Performance Monitoring Middleware
 *
 * Tracks:
 * - Request/response times
 * - Slow queries
 * - Memory usage
 * - Active connections
 * - Error rates
 * - API endpoint usage
 */

const { Sequelize } = require('sequelize')
const sequelize = require('../config/database')

// Performance metrics storage (in-memory, rotated every hour)
const metrics = {
  requests: [],
  slowQueries: [],
  errors: [],
  endpoints: new Map(),
  startTime: Date.now(),
}

const SLOW_QUERY_THRESHOLD = 1000 // 1 second
const MAX_METRICS = 10000

/**
 * Request timing middleware
 */
function requestTimer(req, res, next) {
  const start = process.hrtime.bigint()

  res.on('finish', () => {
    const end = process.hrtime.bigint()
    const duration = Number(end - start) / 1e6 // Convert to ms

    const record = {
      method: req.method,
      path: req.path,
      statusCode: res.statusCode,
      duration,
      timestamp: new Date().toISOString(),
      userId: req.user?.id,
      ip: req.ip || req.connection?.remoteAddress,
    }

    // Store metric
    metrics.requests.push(record)

    // Trim old metrics
    if (metrics.requests.length > MAX_METRICS) {
      metrics.requests = metrics.requests.slice(-MAX_METRICS / 2)
    }

    // Track endpoint usage
    const endpoint = `${req.method} ${req.path}`
    if (!metrics.endpoints.has(endpoint)) {
      metrics.endpoints.set(endpoint, { count: 0, totalDuration: 0, errors: 0 })
    }
    const endpointStats = metrics.endpoints.get(endpoint)
    endpointStats.count++
    endpointStats.totalDuration += duration
    if (res.statusCode >= 400) endpointStats.errors++

    // Log slow requests
    if (duration > SLOW_QUERY_THRESHOLD) {
      console.warn(`[SLOW] ${req.method} ${req.path} took ${duration.toFixed(0)}ms`)
    }

    // Track errors
    if (res.statusCode >= 500) {
      metrics.errors.push({
        method: req.method,
        path: req.path,
        statusCode: res.statusCode,
        timestamp: new Date().toISOString(),
      })
    }
  })

  next()
}

/**
 * SQL query logger (attaches to Sequelize)
 */
function setupQueryLogger() {
  sequelize.options.logging = (query, timing) => {
    if (timing && timing > SLOW_QUERY_THRESHOLD) {
      console.warn(`[SLOW QUERY] ${timing}ms: ${query.substring(0, 200)}`)
      metrics.slowQueries.push({
        query: query.substring(0, 500),
        duration: timing,
        timestamp: new Date().toISOString(),
      })

      // Trim
      if (metrics.slowQueries.length > 1000) {
        metrics.slowQueries = metrics.slowQueries.slice(-500)
      }
    }
  }
}

/**
 * Get current performance metrics
 */
function getMetrics() {
  const uptime = Date.now() - metrics.startTime
  const totalRequests = metrics.requests.length
  const totalErrors = metrics.errors.length

  // Calculate average response time
  const avgDuration = totalRequests > 0
    ? metrics.requests.reduce((sum, r) => sum + r.duration, 0) / totalRequests
    : 0

  // Calculate p95 response time
  const sorted = [...metrics.requests].sort((a, b) => a.duration - b.duration)
  const p95Index = Math.floor(sorted.length * 0.95)
  const p95Duration = sorted[p95Index]?.duration || 0

  // Calculate p99 response time
  const p99Index = Math.floor(sorted.length * 0.99)
  const p99Duration = sorted[p99Index]?.duration || 0

  // Get top slow endpoints
  const topEndpoints = [...metrics.endpoints.entries()]
    .map(([endpoint, stats]) => ({
      endpoint,
      count: stats.count,
      avgDuration: stats.totalDuration / stats.count,
      errorRate: (stats.errors / stats.count * 100).toFixed(2) + '%',
    }))
    .sort((a, b) => b.avgDuration - a.avgDuration)
    .slice(0, 10)

  // Get memory usage
  const memUsage = process.memoryUsage()

  return {
    uptime: Math.floor(uptime / 1000) + 's',
    requests: {
      total: totalRequests,
      errors: totalErrors,
      errorRate: totalRequests > 0 ? (totalErrors / totalRequests * 100).toFixed(2) + '%' : '0%',
    },
    responseTime: {
      average: Math.round(avgDuration) + 'ms',
      p95: Math.round(p95Duration) + 'ms',
      p99: Math.round(p99Duration) + 'ms',
    },
    slowQueries: metrics.slowQueries.length,
    topEndpoints,
    memory: {
      rss: Math.round(memUsage.rss / 1024 / 1024) + 'MB',
      heapUsed: Math.round(memUsage.heapUsed / 1024 / 1024) + 'MB',
      heapTotal: Math.round(memUsage.heapTotal / 1024 / 1024) + 'MB',
    },
    database: {
      connections: sequelize.connectionManager?.pool?.size || 'N/A',
      idle: sequelize.connectionManager?.pool?.idle || 'N/A',
    },
  }
}

/**
 * Get request history (for charts)
 */
function getRequestHistory(minutes = 60) {
  const cutoff = new Date(Date.now() - minutes * 60 * 1000)
  return metrics.requests.filter(r => new Date(r.timestamp) > cutoff)
}

/**
 * Get slow queries
 */
function getSlowQueries(limit = 50) {
  return metrics.slowQueries.slice(-limit)
}

/**
 * Get error log
 */
function getErrorLog(limit = 50) {
  return metrics.errors.slice(-limit)
}

/**
 * Reset metrics (call hourly)
 */
function resetMetrics() {
  metrics.requests = []
  metrics.slowQueries = []
  metrics.errors = []
  metrics.endpoints.clear()
  metrics.startTime = Date.now()
}

// Auto-reset every hour
setInterval(resetMetrics, 60 * 60 * 1000)

module.exports = {
  requestTimer,
  setupQueryLogger,
  getMetrics,
  getRequestHistory,
  getSlowQueries,
  getErrorLog,
  resetMetrics,
}
