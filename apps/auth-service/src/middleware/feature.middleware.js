const { sendError } = require('@aerospace/shared-utils')
const { config } = require('../config')

/**
 * Hide plant-management endpoints when the deployment runs in
 * single-facility mode. Returning 404 keeps the module invisible rather than
 * advertising a disabled feature.
 */
function requireMultiLevelOrg(_req, res, next) {
  if (config.features?.multiLevelOrg === false) {
    return sendError(res, 'Not found', 404)
  }
  return next()
}

module.exports = { requireMultiLevelOrg }
