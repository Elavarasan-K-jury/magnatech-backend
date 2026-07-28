const { verifyToken } = require('./jwt')
const { sendError } = require('./response')
const { callInternalApi } = require('./internalApiClient')

let jwtSecret = null
let authServiceBaseUrl = null

function configurePermissionMiddleware(secret, baseUrl) {
  jwtSecret = secret
  authServiceBaseUrl = baseUrl
}

function requirePermission(...args) {
  const slug = args[0]
  const action = args.length > 1 ? args[1] : null
  return async (req, res, next) => {
    try {
      const authHeader = req.headers.authorization
      if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return sendError(res, 'Authentication required', 401)
      }

      const token = authHeader.split(' ')[1]
      const decoded = verifyToken(token, jwtSecret)

      if (decoded.permissions) {
        if (decoded.permissions.includes('SYSTEM_ADMIN') || decoded.permissions.includes('ALL_ACCESS')) {
          req.user = { id: decoded.id, email: decoded.email, roleSlug: decoded.roleSlug || '', permissions: decoded.permissions || [] }
          return next()
        }
      }

      if (authServiceBaseUrl) {
        try {
          const url = `${authServiceBaseUrl}/internal/check-permission?userId=${decoded.id}&permission=${slug || ''}${action ? `&action=${action}` : ''}`
          const result = await callInternalApi(url)
          if (result.data && result.data.hasPermission) {
            req.user = { id: decoded.id, email: decoded.email, roleSlug: decoded.roleSlug || '', permissions: result.data.permissions || [] }
            return next()
          }
          return sendError(res, 'Insufficient permissions', 403)
        } catch {
          if (decoded.permissions) {
            if (slug && !decoded.permissions.includes(slug)) {
              return sendError(res, 'Insufficient permissions', 403)
            }
            req.user = { id: decoded.id, email: decoded.email, roleSlug: decoded.roleSlug || '', permissions: decoded.permissions }
            return next()
          }
          return sendError(res, 'Insufficient permissions', 403)
        }
      }

      if (decoded.permissions) {
        if (slug && !decoded.permissions.includes(slug)) {
          return sendError(res, 'Insufficient permissions', 403)
        }
        req.user = { id: decoded.id, email: decoded.email, roleSlug: decoded.roleSlug || '', permissions: decoded.permissions }
        return next()
      }
      return sendError(res, 'Insufficient permissions', 403)
    } catch (error) {
      return sendError(res, 'Invalid or expired token', 401)
    }
  }
}

module.exports = { configurePermissionMiddleware, requirePermission }