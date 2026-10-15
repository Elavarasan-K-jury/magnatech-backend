const { verifyToken, sendError, isSessionActive } = require('@aerospace/shared-utils')
const { config } = require('../config')
const sequelize = require('../config/database')

const authenticate = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return sendError(res, 'No token provided', 401)
    }

    const token = authHeader.split(' ')[1]
    const decoded = verifyToken(token, config.jwt.secret)

    // Single-session enforcement: every token must carry a live session id
    // (kicked immediately when the same account logs in elsewhere).
    if (!decoded.sid || !(await isSessionActive(sequelize, decoded.sid))) {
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

module.exports = { authenticate }
