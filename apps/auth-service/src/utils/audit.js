'use strict'

/**
 * Security Audit Logger
 *
 * Logs security-related events:
 * - IP blocked/allowed
 * - Login attempts
 * - Permission changes
 * - Data access
 * - Suspicious activity
 */

const { Sequelize } = require('sequelize')
const sequelize = require('../config/database')

// Security events table (auto-created)
const SecurityAudit = sequelize.define('security_audit', {
  id: { type: Sequelize.UUID, defaultValue: Sequelize.UUIDV4, primaryKey: true },
  eventType: { type: Sequelize.STRING(50), allowNull: false },
  userId: { type: Sequelize.UUID, allowNull: true },
  ip: { type: Sequelize.STRING(45), allowNull: true },
  details: { type: Sequelize.JSONB, allowNull: true },
  severity: { type: Sequelize.STRING(20), defaultValue: 'INFO' },
}, {
  tableName: 'security_audit',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: false,
})

// Auto-create table on startup
SecurityAudit.sync({ alter: true }).catch(err => {
  console.error('Failed to create security_audit table:', err.message)
})

/**
 * Audit a security event
 */
async function auditSecurity(eventType, userId, details = {}, severity = 'INFO') {
  try {
    const ip = details.ip || details.clientIp || 'unknown'
    await SecurityAudit.create({
      eventType,
      userId,
      ip,
      details: { ...details, ip: undefined, clientIp: undefined },
      severity,
    })
  } catch (error) {
    console.error('Security audit error:', error.message)
  }
}

/**
 * Get recent security events
 */
async function getRecentEvents(limit = 100, filters = {}) {
  const where = {}
  if (filters.userId) where.userId = filters.userId
  if (filters.eventType) where.eventType = filters.eventType
  if (filters.severity) where.severity = filters.severity
  if (filters.startDate) where.created_at = { [Sequelize.Op.gte]: filters.startDate }

  return SecurityAudit.findAll({
    where,
    order: [['created_at', 'DESC']],
    limit,
  })
}

/**
 * Get IP access summary
 */
async function getIpAccessSummary(userId) {
  const results = await sequelize.query(`
    SELECT
      ip,
      COUNT(*) as access_count,
      MAX(created_at) as last_access
    FROM security_audit
    WHERE user_id = :userId
    AND event_type IN ('LOGIN_SUCCESS', 'IP_ALLOWED', 'API_ACCESS')
    GROUP BY ip
    ORDER BY access_count DESC
  `, {
    replacements: { userId },
    type: Sequelize.QueryTypes.SELECT,
  })

  return results
}

module.exports = { auditSecurity, getRecentEvents, getIpAccessSummary, SecurityAudit }
