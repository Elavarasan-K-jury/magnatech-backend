const { User, Department, Role, RolePermission, UserPermission, Permission, LoginLog, sequelize } = require('../models')
const { plantAssignmentService, plantAccessPayload, serializeAssignment } = require('./plantAssignment.service')
const { plantService } = require('./plant.service')
const { config } = require('../config')
const { Op } = require('sequelize')
const { AppError, NotFoundError, hashPassword, redisDel, getRedisClient, decryptAssociations, emitEvent, revokeAllUserSessions, invalidateSessionVerdicts } = require('@aerospace/shared-utils')
const { getChildrenOf } = require('../utils/permission-tree')
const { generateTemporaryPassword } = require('../utils/tempPassword')

async function invalidateUserPermsCache(userId) {
  if (userId) await redisDel(`perms:${userId}`)
}

async function invalidateAllPermsCache() {
  try {
    const redis = getRedisClient()
    let cursor = '0'
    do {
      const [nextCursor, keys] = await redis.scan(cursor, 'MATCH', 'perms:*', 'COUNT', 200)
      cursor = nextCursor
      if (keys.length > 0) await redis.del(...keys)
    } while (cursor !== '0')
  } catch (err) {
    console.error('perms cache flush error:', err.message)
  }
}

class UserService {
  async findAll(query = {}) {
    const where = {}
    if (query.isActive !== undefined) where.isActive = query.isActive === 'true'
    if (query.departmentId) where.departmentId = query.departmentId
    if (query.roleId) where.roleId = query.roleId
    if (query.search) {
      where[Op.or] = [
        { firstName: { [Op.iLike]: `%${query.search}%` } },
        { lastName: { [Op.iLike]: `%${query.search}%` } },
        { email: { [Op.iLike]: `%${query.search}%` } },
        { employeeCode: { [Op.iLike]: `%${query.search}%` } },
      ]
    }

    const page = parseInt(query.page, 10) || 1
    const limit = parseInt(query.limit, 10) || 20
    const offset = (page - 1) * limit

    const systemAdminRole = await Role.findOne({ where: { slug: 'system-admin' } })
    if (systemAdminRole) {
      const existingRoleFilter = where.roleId
      if (existingRoleFilter) {
        if (existingRoleFilter === systemAdminRole.id) {
          return { users: [], total: 0, page, limit }
        }
        where.roleId = { [Op.and]: [existingRoleFilter, { [Op.ne]: systemAdminRole.id }] }
      } else {
        where.roleId = { [Op.ne]: systemAdminRole.id }
      }
    }

    const { rows, count } = await User.findAndCountAll({
      where,
      include: [
        { association: 'department', attributes: ['id', 'name', 'slug'] },
        { association: 'role', attributes: ['id', 'name', 'slug'] },
        {
          association: 'plantAssignments',
          required: false,
          include: [{ association: 'plant', required: false, attributes: ['id', 'name', 'code', 'city', 'state', 'country', 'isActive'] }],
        },
      ],
      order: [['createdAt', 'DESC']],
      limit,
      offset,
      distinct: true,
    })

    await decryptAssociations(rows)
    const singleAccess = config.features?.multiLevelOrg === false
      ? await this.singlePlantAccess()
      : null
    return {
      users: rows.map((u) => this.sanitize(u, singleAccess || this.plantAccessFromUser(u))),
      total: count,
      page,
      limit,
    }
  }

  async findOptions(permissionSlug) {
    const where = { isActive: true }
    if (permissionSlug) {
      const permission = await Permission.findOne({ where: { slug: permissionSlug }, attributes: ['id'] })
      const roleGrants = await RolePermission.findAll({
        attributes: ['roleId'],
        include: [{
          association: 'permission',
          attributes: [],
          where: { [Op.or]: [{ slug: permissionSlug }, { module: 'All' }] },
          required: true,
        }],
      })
      const roleIds = [...new Set(roleGrants.map((row) => row.roleId))]
      const userGrants = permission
        ? await UserPermission.findAll({
          where: { permissionId: permission.id, canView: true },
          attributes: ['userId'],
        })
        : []
      const userIds = [...new Set(userGrants.map((row) => row.userId))]
      const allowed = []
      if (roleIds.length) allowed.push({ roleId: { [Op.in]: roleIds } })
      if (userIds.length) allowed.push({ id: { [Op.in]: userIds } })
      if (allowed.length === 0) return []
      where[Op.or] = allowed
    }

    return User.findAll({
      where,
      attributes: ['id', 'firstName', 'lastName', 'email', 'employeeCode', 'level'],
      include: [
        { association: 'role', attributes: ['name'] },
        { association: 'department', attributes: ['name'] },
      ],
      order: [['firstName', 'ASC'], ['lastName', 'ASC']],
    })
  }

  async findById(id) {
    const user = await User.findByPk(id, {
      include: [
        { association: 'department', attributes: ['id', 'name', 'slug'] },
        { association: 'role', attributes: ['id', 'name', 'slug'] },
        {
          association: 'plantAssignments',
          required: false,
          include: [{ association: 'plant', required: false, attributes: ['id', 'name', 'code', 'city', 'state', 'country', 'isActive'] }],
        },
      ],
    })
    if (!user) throw new NotFoundError('User')
    const access = config.features?.multiLevelOrg === false
      ? await this.singlePlantAccess()
      : this.plantAccessFromUser(user)
    return this.sanitize(user, access)
  }

  async create(data, actorId = null) {
    const existing = await User.findOne({ where: { email: data.email }, paranoid: false })
    if (existing) {
      if (!existing.deletedAt) throw new AppError(409, 'Email already registered')
      await UserPermission.destroy({ where: { userId: existing.id } })
      await existing.destroy({ force: true })
    }
    if (data.employeeCode) {
      const codeClash = await User.findOne({ where: { employeeCode: data.employeeCode }, paranoid: false })
      if (codeClash) {
        if (!codeClash.deletedAt) throw new AppError(409, 'Employee code already exists')
        await UserPermission.destroy({ where: { userId: codeClash.id } })
        await codeClash.destroy({ force: true })
      }
    }

    const providedPassword = data.password || null
    const temporaryPassword = providedPassword || generateTemporaryPassword()
    const passwordHash = await hashPassword(temporaryPassword)
    const { permissionActions, permissionIds, password, plantIds = [], primaryPlantId = null, ...userData } = data

    const role = await Role.findByPk(userData.roleId, {
      include: [{ association: 'permissions', attributes: ['module'] }],
    })
    const roleHasAllAccess = role?.permissions?.some((p) => p.module === 'All')
    const singlePlant = config.features?.multiLevelOrg === false
    let selectedPlantIds = [...new Set(plantIds.filter(Boolean))]
    let effectivePrimaryPlantId = primaryPlantId

    if (singlePlant) {
      const defaultPlant = await plantService.ensureDefaultPlant()
      if (!defaultPlant) throw new AppError(500, 'Default plant is not configured')
      selectedPlantIds = [defaultPlant.id]
      effectivePrimaryPlantId = defaultPlant.id
    }

    if (!singlePlant && !roleHasAllAccess && selectedPlantIds.length === 0) {
      throw new AppError(400, 'At least one plant is required')
    }
    if (selectedPlantIds.length > 0) await plantAssignmentService.assertPlants(selectedPlantIds)

    const user = await User.create({ ...userData, passwordHash, mustChangePassword: true })

    if (!roleHasAllAccess && permissionActions && permissionActions.length > 0) {
      const entries = permissionActions.map((pa) => ({
        userId: user.id,
        permissionId: pa.permissionId,
        canCreate: pa.canCreate || false,
        canView: pa.canView || false,
        canEdit: pa.canEdit || false,
        canDelete: pa.canDelete || false,
      }))
      await UserPermission.bulkCreate(entries)
    } else     if (!roleHasAllAccess && permissionIds && permissionIds.length > 0) {
      const perms = await Permission.findAll({ where: { id: permissionIds } })
      const entries = perms.map((p) => ({ userId: user.id, permissionId: p.id, canView: true, canCreate: true, canEdit: true, canDelete: true }))
      await UserPermission.bulkCreate(entries)
    }

    if (selectedPlantIds.length > 0) {
      await plantAssignmentService.setInitialPlants(user.id, {
        plantIds: selectedPlantIds,
        primaryPlantId: effectivePrimaryPlantId,
        actorId,
      })
    }

    const result = await this.findById(user.id)
    emitEvent('auth.user.created', { userId: user.id, email: user.email, firstName: user.firstName, lastName: user.lastName, roleId: user.roleId })
    return {
      ...result,
      mustChangePassword: true,
      ...(providedPassword ? {} : { temporaryPassword }),
    }
  }

  async singlePlantAccess() {
    const plant = await plantService.ensureDefaultPlant()
    return {
      plants: plant ? [plant] : [],
      plantIds: plant ? [plant.id] : [],
      primaryPlantId: plant?.id || null,
      assignments: [],
      scheduledAssignments: [],
    }
  }

  async getPlantAccess(id) {
    const user = await User.findByPk(id, { attributes: ['id'] })
    if (!user) throw new NotFoundError('User')
    if (config.features?.multiLevelOrg === false) {
      return this.singlePlantAccess()
    }
    return plantAssignmentService.getUserPlantAccess(id)
  }

  async updatePlants(id, payload, actorId = null) {
    await this.findById(id)
    return plantAssignmentService.transferPlants(id, { ...payload, actorId })
  }

  async cancelScheduledPlants(id) {
    await this.findById(id)
    return plantAssignmentService.cancelScheduledTransfer(id)
  }

  plantAccessFromUser(user) {
    const rows = user.plantAssignments || []
    const now = new Date()
    const current = rows.filter((row) => {
      const from = new Date(row.validFrom)
      const to = row.validTo ? new Date(row.validTo) : null
      return from <= now && (!to || to > now) && row.plant?.isActive !== false
    })
    const scheduled = rows.filter((row) => row.status === 'scheduled' && new Date(row.validFrom) > now)
    const primary = current.find((row) => row.isPrimary) || current[0]
    return {
      plants: current.map((row) => row.plant).filter(Boolean),
      plantIds: current.map((row) => row.plantId),
      primaryPlantId: primary?.plantId || null,
      assignments: rows.map(serializeAssignment),
      scheduledAssignments: scheduled.map(serializeAssignment),
    }
  }

  async update(id, data) {
    const user = await User.findByPk(id)
    if (!user) throw new NotFoundError('User')

    if (data.email && data.email !== user.email) {
      const existing = await User.findOne({ where: { email: data.email } })
      if (existing) throw new AppError(409, 'Email already in use')
    }

    const updates = {}
    if (data.firstName !== undefined) updates.firstName = data.firstName
    if (data.lastName !== undefined) updates.lastName = data.lastName
    if (data.email !== undefined) updates.email = data.email
    if (data.employeeCode !== undefined) updates.employeeCode = data.employeeCode
    if (data.level !== undefined) updates.level = data.level
    if (data.departmentId !== undefined) updates.departmentId = data.departmentId
    if (data.roleId !== undefined) updates.roleId = data.roleId
    if (data.dateOfBirth !== undefined) updates.dateOfBirth = data.dateOfBirth
    if (data.avatarUrl !== undefined) updates.avatarUrl = data.avatarUrl
    if (data.aboutMe !== undefined) updates.aboutMe = data.aboutMe
    if (data.whatsappSupportVisible !== undefined) updates.whatsappSupportVisible = !!data.whatsappSupportVisible

    await user.update(updates)
    const result = await this.findById(user.id)
    emitEvent('auth.user.updated', { userId: user.id, email: user.email, firstName: user.firstName, lastName: user.lastName })
    return result
  }

  async delete(id) {
    const user = await User.findByPk(id)
    if (!user) throw new NotFoundError('User')
    const role = await Role.findByPk(user.roleId)
    if (role && role.slug === 'system-admin') {
      throw new AppError(403, 'Cannot delete system administrator')
    }
    await user.destroy()
  }

  async toggleStatus(id) {
    const user = await User.findByPk(id)
    if (!user) throw new NotFoundError('User')
    const role = await Role.findByPk(user.roleId)
    if (role && role.slug === 'system-admin') {
      throw new AppError(403, 'Cannot deactivate system administrator')
    }
    await user.update({ isActive: !user.isActive })
    return this.findById(user.id)
  }

  async updateRole(id, roleId) {
    const user = await User.findByPk(id)
    if (!user) throw new NotFoundError('User')

    const role = await Role.findByPk(roleId)
    if (!role) throw new NotFoundError('Role')

    await user.update({ roleId })
    await invalidateUserPermsCache(id)
    return this.findById(user.id)
  }

  async updateDepartment(id, departmentId) {
    const user = await User.findByPk(id)
    if (!user) throw new NotFoundError('User')

    const department = await Department.findByPk(departmentId)
    if (!department) throw new NotFoundError('Department')

    await user.update({ departmentId })
    return this.findById(user.id)
  }

  async getPermissions(id) {
    const user = await User.findByPk(id, { attributes: ['roleId'] })
    if (!user) throw new NotFoundError('User')

    const rolePermissions = await RolePermission.findAll({
      where: { roleId: user.roleId },
      include: [{ association: 'permission', attributes: ['id', 'name', 'slug', 'module', 'feature', 'scope', 'parentId'], where: { isActive: true }, required: true }],
    })

    return rolePermissions.map((rp) => rp.permission)
  }

  async updateUserPermissions(id, payload) {
    const user = await User.findByPk(id)
    if (!user) throw new NotFoundError('User')

    let entries = []

    if (Array.isArray(payload)) {
      if (payload.length > 0 && typeof payload[0] === 'string') {
        const perms = await Permission.findAll({ where: { id: payload } })
        entries = perms.map((p) => ({ userId: id, permissionId: p.id, canView: true, canCreate: true, canEdit: true, canDelete: true }))
      } else {
        entries = payload.map((pa) => ({
          userId: id,
          permissionId: pa.permissionId,
          canCreate: pa.canCreate || false,
          canView: pa.canView || false,
          canEdit: pa.canEdit || false,
          canDelete: pa.canDelete || false,
        }))
      }
    } else if (payload?.permissionActions) {
      entries = payload.permissionActions.map((pa) => ({
        userId: id,
        permissionId: pa.permissionId,
        canCreate: pa.canCreate || false,
        canView: pa.canView || false,
        canEdit: pa.canEdit || false,
        canDelete: pa.canDelete || false,
      }))
    }

    await UserPermission.destroy({ where: { userId: id }, force: true })
    if (entries.length > 0) {
      await UserPermission.bulkCreate(entries)
    }
    await invalidateUserPermsCache(id)

    return this.findById(id)
  }

  async getUserPermissionActions(id) {
    const user = await User.findByPk(id)
    if (!user) throw new NotFoundError('User')

    const permAttrs = ['id', 'slug', 'name', 'module', 'feature', 'scope', 'parentId']

    const rolePerms = await RolePermission.findAll({
      where: { roleId: user.roleId },
      include: [{ association: 'permission', attributes: permAttrs }],
    })

    const userPerms = await UserPermission.findAll({
      where: { userId: id },
      include: [{ association: 'permission', attributes: permAttrs }],
    })

    const roleHasAllAccess = rolePerms.some((rp) => rp.permission.module === 'All')

    const actionMap = {}
    for (const up of userPerms) {
      actionMap[up.permissionId] = {
        canCreate: up.canCreate,
        canView: up.canView,
        canEdit: up.canEdit,
        canDelete: up.canDelete,
      }
    }

    const grantedSlugs = [...new Set([
      ...rolePerms.map((rp) => rp.permission.slug),
      ...userPerms.map((up) => up.permission.slug),
    ])]

    // A headline grant covers every feature permission beneath it.
    const headlineCovered = new Set()
    for (const slug of grantedSlugs) {
      const children = await getChildrenOf(slug)
      for (const child of children) headlineCovered.add(child)
    }

    const rows = await Permission.findAll({
      where: { slug: [...new Set([...grantedSlugs, ...headlineCovered])] },
      attributes: permAttrs,
      order: [['module', 'ASC'], ['name', 'ASC']],
    })

    const ownActionBySuffix = {
      VIEW: 'canView', CREATE: 'canCreate', EDIT: 'canEdit', DELETE: 'canDelete',
    }
    function defaultActions(slug) {
      const m = slug.match(/_(VIEW|CREATE|EDIT|DELETE)$/)
      if (!m) return { canCreate: true, canView: true, canEdit: true, canDelete: true }
      const key = ownActionBySuffix[m[1]]
      return { canCreate: false, canView: false, canEdit: false, canDelete: false, [key]: true }
    }
    const ALL_ACTIONS = { canCreate: true, canView: true, canEdit: true, canDelete: true }

    return {
      allAccess: roleHasAllAccess,
      permissions: rows.map((p) => ({
        permissionId: p.id,
        slug: p.slug,
        name: p.name,
        module: p.module,
        feature: p.feature,
        scope: p.scope,
        parentId: p.parentId,
        actions: actionMap[p.id] || (headlineCovered.has(p.slug) ? ALL_ACTIONS : defaultActions(p.slug)),
      })),
    }
  }

  async getUpcomingBirthdays(limit = 10) {
    const today = new Date()
    const currentMonth = today.getMonth() + 1
    const currentDay = today.getDate()

    const users = await User.findAll({
      where: {
        dateOfBirth: { [Op.ne]: null },
        isActive: true,
      },
      include: [
        { association: 'department', attributes: ['id', 'name', 'slug'] },
        { association: 'role', attributes: ['id', 'name', 'slug'] },
      ],
      attributes: ['id', 'firstName', 'lastName', 'email', 'employeeCode', 'dateOfBirth', 'departmentId', 'roleId'],
      limit,
    })

    await decryptAssociations(users)
    const withUpcoming = users
      .map((u) => {
        const dob = new Date(u.dateOfBirth)
        const thisYear = new Date(today.getFullYear(), dob.getMonth(), dob.getDate())
        const nextYear = new Date(today.getFullYear() + 1, dob.getMonth(), dob.getDate())
        const diffThis = thisYear - today
        const diffNext = nextYear - today
        const daysUntil = diffThis >= 0 ? Math.ceil(diffThis / 86400000) : Math.ceil(diffNext / 86400000)
        return { ...this.sanitize(u), daysUntilBirthday: daysUntil }
      })
      .filter((u) => u.daysUntilBirthday <= 60)
      .sort((a, b) => a.daysUntilBirthday - b.daysUntilBirthday)
      .slice(0, limit)

    return withUpcoming
  }

  async resetPassword(id, newPassword) {
    const user = await User.findByPk(id)
    if (!user) throw new NotFoundError('User')

    const providedPassword = newPassword || null
    const temporaryPassword = providedPassword || generateTemporaryPassword()
    const passwordHash = await hashPassword(temporaryPassword)
    const transaction = await sequelize.transaction()
    let sessionIds = []
    try {
      sessionIds = await revokeAllUserSessions(sequelize, id, { transaction })
      await User.update(
        { passwordHash, mustChangePassword: true },
        { where: { id }, transaction }
      )
      await transaction.commit()
    } catch (err) {
      await transaction.rollback().catch(() => {})
      throw err
    }

    try {
      await invalidateSessionVerdicts(sessionIds)
    } catch (err) {
      console.error(`[auth] Session cache invalidation failed for user ${id}: ${err.name}`)
      throw new AppError(503, 'Password reset committed but session cache invalidation failed; retry the reset')
    }

    const result = await this.findById(id)
    return {
      ...result,
      mustChangePassword: true,
      ...(providedPassword ? {} : { temporaryPassword }),
    }
  }

  sanitize(user, plantAccess = null) {
    const accessPayload = plantAccessPayload(plantAccess)
    return {
      id: user.id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      employeeCode: user.employeeCode,
      level: user.level || undefined,
      departmentId: user.departmentId,
      department: user.department || undefined,
      roleId: user.roleId,
      role: user.role || undefined,
      isActive: user.isActive,
      isVerified: user.isVerified,
      mustChangePassword: user.mustChangePassword ?? false,
      dateOfBirth: user.dateOfBirth || undefined,
      avatarUrl: user.avatarUrl || undefined,
      aboutMe: user.aboutMe || undefined,
      lastLoginAt: user.lastLoginAt,
      ipRestrictionEnabled: user.ipRestrictionEnabled || false,
      whatsappSupportVisible: user.whatsappSupportVisible ?? false,
      ...accessPayload,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    }
  }
}

module.exports = { UserService, userService: new UserService() }
