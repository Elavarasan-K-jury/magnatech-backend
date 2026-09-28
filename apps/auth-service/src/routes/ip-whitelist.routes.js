'use strict'

/**
 * IP Whitelist Management Routes
 *
 * Admin endpoints to manage user IP restrictions:
 * - GET /api/users/:id/ips - Get user's allowed IPs
 * - POST /api/users/:id/ips - Add IP to whitelist
 * - DELETE /api/users/:id/ips/:ip - Remove IP from whitelist
 * - PATCH /api/users/:id/ip-restriction - Enable/disable IP restriction
 * - GET /api/security/ip-audit - View IP access logs
 */

const express = require('express')
const router = express.Router()
const { User } = require('../models')
const { sendSuccess, sendError } = require('@aerospace/shared-utils')
const { authenticate } = require('../middleware/auth.middleware')
const { requirePermission } = require('../middleware/rbac.middleware')
const { clearIpCache } = require('../middleware/ipWhitelist')

// All routes require authentication + admin role
router.use(authenticate)
router.use(requirePermission('SYSTEM_ADMIN'))

/**
 * Get user's allowed IPs
 */
router.get('/users/:id/ips', async (req, res) => {
  try {
    const user = await User.findByPk(req.params.id, {
      attributes: ['id', 'email', 'firstName', 'lastName', 'allowedIps', 'ipRestrictionEnabled']
    })

    if (!user) {
      return sendError(res, 'User not found', 404)
    }

    sendSuccess(res, {
      id: user.id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      ipRestrictionEnabled: user.ipRestrictionEnabled,
      allowedIps: user.allowedIps || []
    })
  } catch (error) {
    sendError(res, error.message, 500)
  }
})

/**
 * Add IP to user's whitelist
 */
router.post('/users/:id/ips', async (req, res) => {
  try {
    const { ip, label } = req.body

    if (!ip) {
      return sendError(res, 'IP address is required', 400)
    }

    // Validate IP format
    if (!isValidIp(ip)) {
      return sendError(res, 'Invalid IP address format', 400)
    }

    const user = await User.findByPk(req.params.id)
    if (!user) {
      return sendError(res, 'User not found', 404)
    }

    const currentIps = user.allowedIps || []

    // Check for duplicate
    if (currentIps.some(item => item.ip === ip)) {
      return sendError(res, 'IP already in whitelist', 400)
    }

    // Add IP with metadata
    const newIp = {
      ip,
      label: label || '',
      addedAt: new Date().toISOString(),
      addedBy: req.user.id
    }

    await user.update({ allowedIps: [...currentIps, newIp] })

    // Clear cache for this user
    clearIpCache(user.id)

    sendSuccess(res, {
      message: 'IP added to whitelist',
      allowedIps: user.allowedIps
    })
  } catch (error) {
    sendError(res, error.message, 500)
  }
})

/**
 * Remove IP from user's whitelist
 */
router.delete('/users/:id/ips/:ip', async (req, res) => {
  try {
    const user = await User.findByPk(req.params.id)
    if (!user) {
      return sendError(res, 'User not found', 404)
    }

    const currentIps = user.allowedIps || []
    const ipToRemove = decodeURIComponent(req.params.ip)

    const filteredIps = currentIps.filter(item => item.ip !== ipToRemove)

    if (filteredIps.length === currentIps.length) {
      return sendError(res, 'IP not found in whitelist', 404)
    }

    await user.update({ allowedIps: filteredIps })

    // Clear cache for this user
    clearIpCache(user.id)

    sendSuccess(res, {
      message: 'IP removed from whitelist',
      allowedIps: user.allowedIps
    })
  } catch (error) {
    sendError(res, error.message, 500)
  }
})

/**
 * Enable/disable IP restriction for user
 */
router.patch('/users/:id/ip-restriction', async (req, res) => {
  try {
    const { enabled } = req.body

    const user = await User.findByPk(req.params.id)
    if (!user) {
      return sendError(res, 'User not found', 404)
    }

    await user.update({ ipRestrictionEnabled: enabled })

    // Clear cache for this user
    clearIpCache(user.id)

    sendSuccess(res, {
      message: `IP restriction ${enabled ? 'enabled' : 'disabled'}`,
      ipRestrictionEnabled: user.ipRestrictionEnabled
    })
  } catch (error) {
    sendError(res, error.message, 500)
  }
})

/**
 * Bulk add IPs (for multiple users)
 */
router.post('/bulk-ips', async (req, res) => {
  try {
    const { userIds, ip, label } = req.body

    if (!userIds || !Array.isArray(userIds) || !ip) {
      return sendError(res, 'userIds array and ip are required', 400)
    }

    if (!isValidIp(ip)) {
      return sendError(res, 'Invalid IP address format', 400)
    }

    const results = []
    for (const userId of userIds) {
      const user = await User.findByPk(userId)
      if (!user) {
        results.push({ userId, status: 'not_found' })
        continue
      }

      const currentIps = user.allowedIps || []
      if (currentIps.some(item => item.ip === ip)) {
        results.push({ userId, status: 'already_exists' })
        continue
      }

      const newIp = {
        ip,
        label: label || '',
        addedAt: new Date().toISOString(),
        addedBy: req.user.id
      }

      await user.update({ allowedIps: [...currentIps, newIp] })
      clearIpCache(user.id)
      results.push({ userId, status: 'added' })
    }

    sendSuccess(res, { results })
  } catch (error) {
    sendError(res, error.message, 500)
  }
})

/**
 * Validate IP format (IPv4, IPv6, CIDR, wildcard)
 */
function isValidIp(ip) {
  // IPv4 exact
  if (/^\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(ip)) return true

  // IPv4 CIDR
  if (/^\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}\/\d{1,2}$/.test(ip)) return true

  // IPv4 wildcard
  if (/^\d{1,3}\.\d{1,3}\.\*\.\*$/.test(ip)) return true

  // IPv6
  if (/^[0-9a-fA-F:]+$/.test(ip)) return true

  // localhost
  if (ip === 'localhost' || ip === '127.0.0.1' || ip === '::1') return true

  return false
}

module.exports = router
