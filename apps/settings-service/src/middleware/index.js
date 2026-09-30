const { requirePermission } = require('@aerospace/shared-utils')
const { authenticate, requireSuperAdmin } = require('./auth.middleware')
const { validateZod } = require('./validateZod')
const { errorHandler } = require('./errorHandler')

module.exports = { authenticate, requireSuperAdmin, requirePermission, validateZod, errorHandler }