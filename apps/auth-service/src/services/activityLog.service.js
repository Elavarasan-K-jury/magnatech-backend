const { Op } = require('sequelize')
const { decryptAssociations } = require('@aerospace/shared-utils')
const { ActivityLog, User } = require('../models')

const MAX_PAGE_SIZE = 100
const MAX_EVENTS_PER_BATCH = 500

function positiveInt(value, fallback, max) {
  const parsed = parseInt(value, 10)
  if (!Number.isFinite(parsed) || parsed < 1) return fallback
  return Math.min(parsed, max)
}

function dateBound(value, endOfDay = false) {
  if (!value) return null
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return null
  if (endOfDay && /^\d{4}-\d{2}-\d{2}$/.test(String(value))) {
    date.setHours(23, 59, 59, 999)
  }
  return date
}

function serializeLog(log) {
  const row = log.get({ plain: true })
  return {
    id: row.id,
    userId: row.userId,
    roleSlug: row.roleSlug,
    departmentId: row.departmentId,
    plantId: row.plantId,
    service: row.service,
    module: row.module,
    action: row.action,
    method: row.method,
    path: row.path,
    statusCode: row.statusCode,
    success: row.success,
    durationMs: row.durationMs,
    ipAddress: row.ipAddress,
    userAgent: row.userAgent,
    sessionId: row.sessionId,
    requestId: row.requestId,
    details: row.details,
    occurredAt: row.occurredAt,
    user: row.user
      ? {
          id: row.user.id,
          firstName: row.user.firstName,
          lastName: row.user.lastName,
          email: row.user.email,
          employeeCode: row.user.employeeCode,
          department: row.user.department || null,
          role: row.user.role || null,
        }
      : null,
  }
}

class ActivityLogService {
  async createEvents(events) {
    if (!Array.isArray(events) || events.length === 0) return { created: 0 }

    const rows = events.slice(0, MAX_EVENTS_PER_BATCH).map((event) => ({
      userId: event.userId || null,
      roleSlug: event.roleSlug || null,
      departmentId: event.departmentId || null,
      plantId: event.plantId || null,
      service: String(event.service || 'unknown').slice(0, 50),
      module: String(event.module || 'Unknown').slice(0, 100),
      action: String(event.action || 'OTHER').slice(0, 40),
      method: String(event.method || 'GET').slice(0, 10),
      path: String(event.path || '').slice(0, 4000),
      statusCode: Number.isInteger(event.statusCode) ? event.statusCode : null,
      success: event.success !== false,
      durationMs: Number.isInteger(event.durationMs) ? event.durationMs : null,
      ipAddress: event.ipAddress || null,
      userAgent: event.userAgent || null,
      sessionId: event.sessionId || null,
      requestId: event.requestId || null,
      details: event.details && typeof event.details === 'object' ? event.details : null,
    }))

    await ActivityLog.bulkCreate(rows)
    return { created: rows.length }
  }

  async recordLoginFailure({ userId = null, meta = {}, reason = 'invalid_credentials' } = {}) {
    try {
      await ActivityLog.create({
        userId,
        service: 'auth',
        module: 'Authentication',
        action: 'LOGIN_FAILED',
        method: 'POST',
        path: '/api/v1/auth/login',
        statusCode: 401,
        success: false,
        ipAddress: meta.ip || null,
        userAgent: meta.userAgent || null,
        details: { reason },
      })
    } catch (error) {
      console.error('[activity-log] Failed to record login failure:', error.message)
    }
  }

  async list(query = {}) {
    const page = positiveInt(query.page, 1, Number.MAX_SAFE_INTEGER)
    const limit = positiveInt(query.limit, 25, MAX_PAGE_SIZE)
    const offset = (page - 1) * limit
    const where = {}

    if (query.userId) where.userId = query.userId
    if (query.module) where.module = query.module
    if (query.action) where.action = query.action

    const from = dateBound(query.dateFrom)
    const to = dateBound(query.dateTo, true)
    if (from || to) {
      where.occurredAt = {}
      if (from) where.occurredAt[Op.gte] = from
      if (to) where.occurredAt[Op.lte] = to
    }

    if (query.result === 'success') where.success = true
    if (query.result === 'failed') {
      where.success = false
      where.statusCode = { [Op.notIn]: [401, 403] }
    }
    if (query.result === 'denied') where.statusCode = { [Op.in]: [401, 403] }

    const search = String(query.search || '').trim()
    if (search) {
      where[Op.or] = [
        { path: { [Op.iLike]: `%${search}%` } },
        { module: { [Op.iLike]: `%${search}%` } },
        { action: { [Op.iLike]: `%${search}%` } },
        { roleSlug: { [Op.iLike]: `%${search}%` } },
      ]
    }

    const { rows, count } = await ActivityLog.findAndCountAll({
      where,
      include: [
        {
          association: 'user',
          attributes: ['id', 'firstName', 'lastName', 'email', 'employeeCode'],
          required: false,
          paranoid: false,
          include: [
            { association: 'department', attributes: ['id', 'name', 'slug'], required: false },
            { association: 'role', attributes: ['id', 'name', 'slug'], required: false },
          ],
        },
      ],
      order: [['occurredAt', 'DESC']],
      limit,
      offset,
      distinct: true,
    })

    await decryptAssociations(rows)

    return {
      logs: rows.map(serializeLog),
      total: count,
      page,
      limit,
    }
  }

  async getUserOptions() {
    const users = await User.findAll({
      attributes: ['id', 'firstName', 'lastName', 'email', 'employeeCode', 'isActive'],
      include: [
        { association: 'department', attributes: ['id', 'name', 'slug'], required: false },
        { association: 'role', attributes: ['id', 'name', 'slug'], required: false },
      ],
      paranoid: false,
    })

    await decryptAssociations(users)

    return users.map((user) => ({
      id: user.id,
      firstName: user.firstName,
      lastName: user.lastName,
      email: user.email,
      employeeCode: user.employeeCode,
      isActive: user.isActive,
      department: user.department || null,
      role: user.role || null,
    })).sort((a, b) => {
      const aName = `${a.firstName || ''} ${a.lastName || ''}`.trim().toLowerCase()
      const bName = `${b.firstName || ''} ${b.lastName || ''}`.trim().toLowerCase()
      return aName.localeCompare(bName)
    })
  }
}

const activityLogService = new ActivityLogService()

module.exports = { ActivityLogService, activityLogService }
