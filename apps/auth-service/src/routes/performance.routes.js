'use strict'

/**
 * Performance Monitoring Routes
 *
 * GET /api/performance/metrics - Current metrics
 * GET /api/performance/history - Request history (for charts)
 * GET /api/performance/slow-queries - Slow query log
 * GET /api/performance/errors - Error log
 * POST /api/performance/reset - Reset metrics
 */

const express = require('express')
const router = express.Router()
const { sendSuccess, sendError } = require('@aerospace/shared-utils')
const { authenticate } = require('../middleware/auth.middleware')
const { requirePermission } = require('../middleware/rbac.middleware')
const {
  getMetrics,
  getRequestHistory,
  getSlowQueries,
  getErrorLog,
  resetMetrics,
} = require('../middleware/performance')
const { getRecentEvents, getIpAccessSummary } = require('../utils/audit')

// All routes require authentication + system admin
router.use(authenticate)
router.use(requirePermission('SYSTEM_ADMIN'))

/**
 * Get current performance metrics
 */
router.get('/metrics', async (req, res) => {
  try {
    const metrics = getMetrics()
    sendSuccess(res, metrics)
  } catch (error) {
    sendError(res, error.message, 500)
  }
})

/**
 * Get request history (for charts)
 */
router.get('/history', async (req, res) => {
  try {
    const minutes = parseInt(req.query.minutes) || 60
    const history = getRequestHistory(minutes)
    sendSuccess(res, { data: history, count: history.length })
  } catch (error) {
    sendError(res, error.message, 500)
  }
})

/**
 * Get slow queries
 */
router.get('/slow-queries', async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 50
    const queries = getSlowQueries(limit)
    sendSuccess(res, { data: queries, count: queries.length })
  } catch (error) {
    sendError(res, error.message, 500)
  }
})

/**
 * Get error log
 */
router.get('/errors', async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 50
    const errors = getErrorLog(limit)
    sendSuccess(res, { data: errors, count: errors.length })
  } catch (error) {
    sendError(res, error.message, 500)
  }
})

/**
 * Get security audit log
 */
router.get('/security-audit', async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 100
    const events = await getRecentEvents(limit, {
      userId: req.query.userId,
      eventType: req.query.eventType,
      severity: req.query.severity,
    })
    sendSuccess(res, { data: events, count: events.length })
  } catch (error) {
    sendError(res, error.message, 500)
  }
})

/**
 * Get IP access summary for a user
 */
router.get('/ip-access/:userId', async (req, res) => {
  try {
    const summary = await getIpAccessSummary(req.params.userId)
    sendSuccess(res, { data: summary })
  } catch (error) {
    sendError(res, error.message, 500)
  }
})

/**
 * Reset metrics (admin only)
 */
router.post('/reset', async (req, res) => {
  try {
    resetMetrics()
    sendSuccess(res, { message: 'Metrics reset successfully' })
  } catch (error) {
    sendError(res, error.message, 500)
  }
})

module.exports = router
