const { sendSuccess, sendError } = require('@aerospace/shared-utils')
const { StorageConfig, User, RolePermission, Permission, UserPermission } = require('../models')
const { config } = require('../config')

const internalAuth = (req, res, next) => {
  const key = req.headers['x-api-key']
  if (!key || key !== config.internalApiKey) {
    return sendError(res, 'Unauthorized', 401)
  }
  next()
}

class InternalController {
  async getActiveStorageConfig(req, res, next) {
    try {
      const record = await StorageConfig.findOne({ where: { isActive: true }, order: [['createdAt', 'DESC']] })
      if (!record) return sendError(res, 'No active storage configuration', 404)
      sendSuccess(res, record.toJSON())
    } catch (error) { next(error) }
  }

  async findUserById(req, res, next) {
    try {
      const user = await User.findByPk(req.params.id, {
        attributes: ['id', 'email', 'firstName', 'lastName', 'employeeCode'],
        include: [
          { association: 'department', attributes: ['name'] },
          { association: 'role', attributes: ['name'] },
        ],
      })
      if (!user) return sendError(res, 'User not found', 404)
      sendSuccess(res, {
        id: user.id,
        email: user.email,
        name: `${user.firstName} ${user.lastName}`.trim(),
        department: user.department?.name || null,
        role: user.role?.name || null,
      })
    } catch (error) { next(error) }
  }

  async checkPermission(req, res, next) {
    try {
      const { userId, permission, action } = req.query
      if (!userId) return sendError(res, 'userId is required', 400)

      const user = await User.findByPk(userId, {
        attributes: ['id', 'roleId'],
        include: [{ association: 'role', attributes: ['slug', 'isActive'] }],
      })
      if (!user) return sendError(res, 'User not found', 404)

      const roleActive = user.role ? user.role.isActive !== false : false

      const rolePerms = roleActive ? await RolePermission.findAll({
        where: { roleId: user.roleId },
        include: [{ association: 'permission', attributes: ['slug', 'module'], where: { isActive: true }, required: true }],
      }) : []
      const permSlugs = rolePerms.map((rp) => rp.permission.slug)
      const allAccess = rolePerms.some((rp) => rp.permission.module === 'All')

      const userPerms = await UserPermission.findAll({
        where: { userId },
        include: [{ association: 'permission', attributes: ['slug', 'module'], where: { isActive: true }, required: true }],
      })
      userPerms.forEach((up) => permSlugs.push(up.permission.slug))
      const userAllAccess = allAccess || userPerms.some((up) => up.permission.module === 'All')

      // Every employee can see their own assigned trainings (My Trainings) by default.
      // All other Training pages require an explicit permission grant.
      const DEFAULT_TRAINING_VIEW = ['TRAINING_ASSIGNMENT_VIEW']
      DEFAULT_TRAINING_VIEW.forEach((slug) => { if (!permSlugs.includes(slug)) permSlugs.push(slug) })

      if (userAllAccess || permSlugs.includes('SYSTEM_ADMIN')) {
        return sendSuccess(res, { hasPermission: true, permissions: permSlugs })
      }

      if (permission) {
        if (!permSlugs.includes(permission)) {
          return sendSuccess(res, { hasPermission: false, permissions: permSlugs })
        }
        if (action) {
          const up = userPerms.find((x) => x.permission.slug === permission)
          if (!up) {
            if (permSlugs.includes(permission)) {
              return sendSuccess(res, { hasPermission: true, permissions: permSlugs })
            }
            return sendSuccess(res, { hasPermission: false, permissions: permSlugs })
          }
          const key = `can${action.charAt(0).toUpperCase() + action.slice(1).toLowerCase()}`
          if (!up[key]) return sendSuccess(res, { hasPermission: false, permissions: permSlugs })
        }
      }

      sendSuccess(res, { hasPermission: true, permissions: permSlugs })
    } catch (error) { next(error) }
  }
}

module.exports = { InternalController, internalController: new InternalController(), internalAuth }