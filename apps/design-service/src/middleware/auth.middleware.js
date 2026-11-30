const { verifyToken, sendError, isSessionActive, attachPlantContext, isOrgModeCompatible } = require('@aerospace/shared-utils')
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

    if (!isOrgModeCompatible(decoded, config.features)) {
      return sendError(res, 'Session expired, please login again', 401)
    }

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
      plantIds: Array.isArray(decoded.plantIds) ? decoded.plantIds : [],
      primaryPlantId: decoded.primaryPlantId || null,
      plantCodes: decoded.plantCodes || {},
      allPlants: !!decoded.allPlants,
    }

    return attachPlantContext(req, res, next, { requireForWrites: true, singlePlant: config.features?.multiLevelOrg === false })
  } catch (error) {
    return sendError(res, 'Invalid or expired token', 401)
  }
}

module.exports = { authenticate }
