const { verifyToken, sendError } = require('@aerospace/shared-utils')
const { config } = require('../config')

const authenticate = (req, res, next) => {
  try {
    const authHeader = req.headers.authorization
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return sendError(res, 'No token provided', 401)
    }

    const token = authHeader.split(' ')[1]
    const decoded = verifyToken(token, config.jwt.secret)

    req.user = {
      id: decoded.id,
      email: decoded.email,
      roleSlug: decoded.roleSlug || '',
      permissions: decoded.permissions || [],
    }

    next()
  } catch (error) {
    return sendError(res, 'Invalid or expired token', 401)
  }
}

module.exports = { authenticate }
