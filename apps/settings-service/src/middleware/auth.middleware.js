const { verifyToken, sendError, isSessionActive } = require('@aerospace/shared-utils')
const { config } = require('../config')
const sequelize = require('../config/database')

async function hasLiveSession(decoded) {
  return Boolean(decoded.sid) && (await isSessionActive(sequelize, decoded.sid))
}

const authenticate = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return sendError(res, 'No token provided', 401)
    }

    const token = authHeader.split(' ')[1]
    const decoded = verifyToken(token, config.jwt.secret)

    if (!(await hasLiveSession(decoded))) {
      return sendError(res, 'Session expired, please login again', 401)
    }

    req.user = {
      id: decoded.id,
      email: decoded.email,
      roleSlug: decoded.roleSlug || '',
      permissions: decoded.permissions || [],
      sid: decoded.sid,
    }

    next()
  } catch (error) {
    return sendError(res, 'Invalid or expired token', 401)
  }
}

const requireSuperAdmin = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return sendError(res, 'No token provided', 401)
    }

    const token = authHeader.split(' ')[1]
    const decoded = verifyToken(token, config.jwt.secret)

    if (!(await hasLiveSession(decoded))) {
      return sendError(res, 'Session expired, please login again', 401)
    }

    const perms = decoded.permissions || []
    if (decoded.roleSlug !== 'system-admin' && !perms.includes('SYSTEM_ADMIN') && !perms.includes('ALL_ACCESS')) {
      return sendError(res, 'Administrator access required', 403)
    }

    req.user = {
      id: decoded.id,
      email: decoded.email,
      roleSlug: decoded.roleSlug || '',
      permissions: perms,
      sid: decoded.sid,
    }

    next()
  } catch (error) {
    return sendError(res, 'Invalid or expired token', 401)
  }
}

module.exports = { authenticate, requireSuperAdmin }
