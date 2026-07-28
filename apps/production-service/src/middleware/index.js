const { requirePermission } = require('@aerospace/shared-utils')
const { authenticate } = require('./auth.middleware')
const { validateZod } = require('./validateZod')
const { errorHandler } = require('./errorHandler')

module.exports = { authenticate, requirePermission, validateZod, errorHandler }
