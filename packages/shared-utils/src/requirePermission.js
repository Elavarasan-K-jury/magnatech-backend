const { verifyToken } = require('./jwt')
const { sendError } = require('./response')
const { callInternalApi } = require('./internalApiClient')

let jwtSecret = null
let authServiceBaseUrl = null

function configurePermissionMiddleware(secret, baseUrl) {
  jwtSecret = secret
  authServiceBaseUrl = baseUrl
}

const ACTION_SUFFIX = /_(VIEW|CREATE|EDIT|DELETE)$/

function deriveAction(slug, explicit) {
  if (explicit) return explicit
  if (!slug) return null
  const m = slug.match(ACTION_SUFFIX)
  return m ? m[1].toLowerCase() : null
}

function requirePermission(...args) {
  const slugs = Array.isArray(args[0]) ? args[0] : [args[0]]
  const explicit = Array.isArray(args[0]) ? null : (args.length > 1 ? args[1] : null)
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
          let granted = null
          for (const slug of slugs) {
            const action = deriveAction(slug, explicit)
            const url = `${authServiceBaseUrl}/internal/check-permission?userId=${decoded.id}&permission=${slug || ''}${action ? `&action=${action}` : ''}`
            const result = await callInternalApi(url)
            if (result.data && result.data.hasPermission) { granted = result; break }
          }
          if (granted) {
            req.user = { id: decoded.id, email: decoded.email, roleSlug: decoded.roleSlug || '', permissions: granted.data.permissions || [] }
            return next()
          }
          return sendError(res, 'Insufficient permissions', 403)
        } catch (error) {
          console.error('[requirePermission] auth-service unreachable, failing closed:', error?.message || error)
          return sendError(res, 'Authorization service unavailable', 503)
        }
      }

      if (decoded.permissions) {
        const named = slugs.filter(Boolean)
        if (named.length && !named.some((slug) => decoded.permissions.includes(slug))) {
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