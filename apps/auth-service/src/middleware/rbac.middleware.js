const { sendError } = require('@aerospace/shared-utils')

const ACTION_MAP = {
  VIEW: 'canView', CREATE: 'canCreate', EDIT: 'canEdit', DELETE: 'canDelete',
}

const ACTION_SUFFIX = /_(VIEW|CREATE|EDIT|DELETE)$/

function deriveAction(slug, explicit) {
  if (explicit) return explicit
  if (!slug) return null
  const m = slug.match(ACTION_SUFFIX)
  return m ? m[1].toLowerCase() : null
}

function hasActionAccess(userActions, slug, action) {
  if (!action || !userActions) return true
  const key = ACTION_MAP[action.toUpperCase()]
  if (!key) return true
  const override = userActions[slug]
  if (!override) return true
  return !!override[key]
}

const requirePermission = (...args) => {
  const slug = args[0]
  const action = deriveAction(slug, args.length > 1 ? args[1] : null)
  return (req, res, next) => {
    if (!req.user) {
      return sendError(res, 'Authentication required', 401)
    }
    if (req.user.permissions.includes('SYSTEM_ADMIN') || req.user.permissions.includes('ALL_ACCESS')) {
      return next()
    }
    if (slug) {
      if (!req.user.permissions.includes(slug)) {
        return sendError(res, 'Insufficient permissions', 403)
      }
      if (action && !hasActionAccess(req.user.userActions, slug, action)) {
        return sendError(res, 'Insufficient permissions', 403)
      }
    }
    next()
  }
}

const requireRole = (...roleSlugs) => {
  return (req, res, next) => {
    if (!req.user) {
      return sendError(res, 'Authentication required', 401)
    }
    if (roleSlugs.includes(req.user.roleSlug)) {
      return next()
    }
    if (req.user.permissions.includes('SYSTEM_ADMIN') || req.user.permissions.includes('ALL_ACCESS')) {
      return next()
    }
    return sendError(res, 'Insufficient role', 403)
  }
}

module.exports = { requirePermission, requireRole }
