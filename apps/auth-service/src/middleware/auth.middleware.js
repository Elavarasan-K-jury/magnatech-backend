const { verifyToken, sendError, isSessionActive, attachPlantContext, isOrgModeCompatible } = require('@aerospace/shared-utils')
const { config } = require('../config')
const sequelize = require('../config/database')
const { User, Role, RolePermission, Permission, UserPermission } = require('../models')
const { Op } = require('sequelize')
const { isIpAllowed, getClientIp } = require('./ipWhitelist')
const { auditSecurity } = require('../utils/audit')
const { expandSlugs, getChildrenOf } = require('../utils/permission-tree')

async function getUserPermissions(userId) {
  const user = await User.findByPk(userId, {
    attributes: ['roleId'],
    include: [{ association: 'role', attributes: ['slug', 'isActive'] }],
  })
  if (!user) return { slugs: [], allAccess: false, actions: {} }

  const roleActive = user.role ? user.role.isActive !== false : false

  const rolePermissions = roleActive ? await RolePermission.findAll({
    where: { roleId: user.roleId },
    include: [{ association: 'permission', attributes: ['slug', 'module'], where: { isActive: true }, required: true }],
  }) : []

  const roleSlugs = rolePermissions.map((rp) => rp.permission.slug)
  const allAccess = rolePermissions.some((rp) => rp.permission.module === 'All')

  const userPerms = await UserPermission.findAll({
    where: { userId },
    include: [{ association: 'permission', attributes: ['slug', 'module'], where: { isActive: true }, required: true }],
  })

  const userSlugs = userPerms.map((up) => up.permission.slug)
  const userAllAccess = allAccess || userPerms.some((up) => up.permission.module === 'All')

  const slugs = await expandSlugs([...new Set([...roleSlugs, ...userSlugs])])
  if (userAllAccess) slugs.push('ALL_ACCESS')

  const actions = {}
  for (const up of userPerms) {
    actions[up.permission.slug] = {
      canCreate: up.canCreate,
      canView: up.canView,
      canEdit: up.canEdit,
      canDelete: up.canDelete,
    }
  }

  // Action flags granted on a headline apply to every feature beneath it,
  // unless the feature itself carries an explicit override.
  for (const up of userPerms) {
    const children = await getChildrenOf(up.permission.slug)
    for (const child of children) {
      if (actions[child]) continue
      actions[child] = {
        canCreate: up.canCreate,
        canView: up.canView,
        canEdit: up.canEdit,
        canDelete: up.canDelete,
      }
    }
  }

  return { slugs, allAccess: userAllAccess, actions }
}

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

    // Single-session enforcement: token must carry a live session id
    // (kicked immediately when the same account logs in elsewhere).
    if (!decoded.sid || !(await isSessionActive(sequelize, decoded.sid))) {
      return sendError(res, 'Session expired, please login again', 401)
    }

    const user = await User.findByPk(decoded.id, {
      attributes: ['id', 'email', 'roleId', 'departmentId', 'isActive'],
      include: [{ association: 'role', attributes: ['slug'] }],
    })

    if (!user || !user.isActive) {
      return sendError(res, 'User not found or inactive', 401)
    }

    const { slugs, allAccess, actions } = await getUserPermissions(user.id)

    // Check IP whitelist (only if enabled for this user)
    const fullUser = await User.findByPk(user.id, { attributes: ['allowedIps', 'ipRestrictionEnabled'] })
    if (fullUser?.ipRestrictionEnabled && fullUser?.allowedIps?.length > 0) {
      const clientIp = getClientIp(req)
      if (!isIpAllowed(clientIp, fullUser.allowedIps)) {
        await auditSecurity('IP_BLOCKED', user.id, {
          ip: clientIp,
          allowedIps: fullUser.allowedIps.map(i => i.ip || i).join(', '),
          reason: 'auth_middleware'
        }, 'WARNING')
        return sendError(res, 'Access denied from this IP address', 403)
      }
    }

    req.user = {
      id: user.id,
      email: user.email,
      roleId: user.roleId,
      roleSlug: user.role?.slug || '',
      departmentId: user.departmentId,
      permissions: slugs,
      allAccess,
      userActions: actions,
      plantIds: Array.isArray(decoded.plantIds) ? decoded.plantIds : [],
      primaryPlantId: decoded.primaryPlantId || null,
      plantCodes: decoded.plantCodes || {},
      allPlants: config.features?.multiLevelOrg === false ? false : (!!decoded.allPlants || allAccess),
      sid: decoded.sid,
    }

    return attachPlantContext(req, res, next, {
      singlePlant: config.features?.multiLevelOrg === false,
    })
  } catch (error) {
    return sendError(res, 'Invalid or expired token', 401)
  }
}

module.exports = { authenticate }
