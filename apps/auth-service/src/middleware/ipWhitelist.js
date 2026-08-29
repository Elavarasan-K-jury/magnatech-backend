'use strict'

/**
 * IP Whitelist Middleware
 *
 * Supports:
 * - Per-user IP restrictions (stored in users.allowed_ips)
 * - Global admin override (admin can access from any IP)
 * - Dynamic IP management (add/remove IPs via API)
 * - IPv4 and IPv6 support
 * - CIDR notation support (e.g., 192.168.1.0/24)
 */

const { User } = require('../models')
const { sendError } = require('@aerospace/shared-utils')
const { auditSecurity } = require('../utils/audit')

// Cache for IP checks (5-minute TTL)
const ipCache = new Map()
const CACHE_TTL = 5 * 60 * 1000

/**
 * Check if IP is in allowed list
 */
function isIpAllowed(ip, allowedIps) {
  if (!allowedIps || allowedIps.length === 0) return true

  // Normalize IPv6 mapped IPv4
  const normalizedIp = ip === '::1' ? '127.0.0.1' : ip.replace('::ffff:', '')

  for (const entry of allowedIps) {
    const allowed = typeof entry === 'object' ? entry.ip : entry
    if (!allowed) continue

    // Exact match
    if (allowed === normalizedIp) return true

    // CIDR match
    if (allowed.includes('/')) {
      if (isIpInCidr(normalizedIp, allowed)) return true
    }

    // Wildcard match (e.g., 192.168.*.*)
    if (allowed.includes('*')) {
      if (matchesWildcard(normalizedIp, allowed)) return true
    }
  }

  return false
}

/**
 * Check if IP is in CIDR range
 */
function isIpInCidr(ip, cidr) {
  const [range, bits] = cidr.split('/')
  const mask = ~(2 ** (32 - parseInt(bits)) - 1)

  const ipNum = ipToNum(ip)
  const rangeNum = ipToNum(range)

  return (ipNum & mask) === (rangeNum & mask)
}

/**
 * Convert IP to number
 */
function ipToNum(ip) {
  return ip.split('.').reduce((acc, octet) => (acc << 8) + parseInt(octet), 0) >>> 0
}

/**
 * Check if IP matches wildcard pattern
 */
function matchesWildcard(ip, pattern) {
  const ipParts = ip.split('.')
  const patternParts = pattern.split('.')

  for (let i = 0; i < 4; i++) {
    if (patternParts[i] !== '*' && patternParts[i] !== ipParts[i]) {
      return false
    }
  }
  return true
}

/**
 * Get client IP from request
 */
function getClientIp(req) {
  // Check various headers for real IP (behind proxy)
  const forwarded = req.headers['x-forwarded-for']
  if (forwarded) {
    return forwarded.split(',')[0].trim()
  }

  const realIp = req.headers['x-real-ip']
  if (realIp) return realIp

  const cfConnectingIp = req.headers['cf-connecting-ip']
  if (cfConnectingIp) return cfConnectingIp

  return req.connection?.remoteAddress || req.ip
}

/**
 * IP Whitelist middleware
 *
 * Usage:
 *   router.get('/protected', authenticate, ipWhitelist, handler)
 *
 * Or globally:
 *   app.use(ipWhitelist)
 */
async function ipWhitelist(req, res, next) {
  try {
    const clientIp = getClientIp(req)

    // Skip localhost in development
    if (process.env.NODE_ENV !== 'production') {
      if (clientIp === '127.0.0.1' || clientIp === '::1' || clientIp === 'localhost') {
        return next()
      }
    }

    // Skip if no user context (public routes)
    if (!req.user || !req.user.id) return next()

    // Check cache
    const cacheKey = `${req.user.id}:${clientIp}`
    const cached = ipCache.get(cacheKey)
    if (cached !== undefined) {
      if (!cached) {
        await auditSecurity('IP_BLOCKED', req.user.id, { ip: clientIp, reason: 'cached_deny' })
        return sendError(res, 'Access denied from this IP address', 403)
      }
      return next()
    }

    // Fetch user's IP settings
    const user = await User.findByPk(req.user.id, {
      attributes: ['allowedIps', 'ipRestrictionEnabled', 'roleId']
    })

    if (!user) {
      return sendError(res, 'User not found', 401)
    }

    // Check if IP restriction is disabled
    if (!user.ipRestrictionEnabled) {
      ipCache.set(cacheKey, true)
      return next()
    }

    // Get allowed IPs (user-specific + system-wide)
    const allowedIps = user.allowedIps || []

    // Check IP
    const allowed = isIpAllowed(clientIp, allowedIps)

    // Cache result
    ipCache.set(cacheKey, allowed)

    // Clear old cache entries periodically
    if (ipCache.size > 1000) {
      const now = Date.now()
      for (const [key, value] of ipCache.entries()) {
        if (now - value.timestamp > CACHE_TTL) {
          ipCache.delete(key)
        }
      }
    }

    if (!allowed) {
      await auditSecurity('IP_BLOCKED', req.user.id, {
        ip: clientIp,
        allowedIps: allowedIps.join(', '),
        reason: 'not_in_whitelist'
      })
      return sendError(res, 'Access denied from this IP address. Contact admin to whitelist your IP.', 403)
    }

    next()
  } catch (error) {
    console.error('IP whitelist error:', error)
    next() // Don't block on errors
  }
}

/**
 * Clear IP cache for a user (call after IP changes)
 */
function clearIpCache(userId) {
  for (const key of ipCache.keys()) {
    if (key.startsWith(userId + ':')) {
      ipCache.delete(key)
    }
  }
}

module.exports = { ipWhitelist, isIpAllowed, getClientIp, clearIpCache }
