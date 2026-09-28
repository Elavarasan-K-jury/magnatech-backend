const { Role, Permission, RolePermission, User } = require('../models')
const { AppError, NotFoundError, getRedisClient } = require('@aerospace/shared-utils')

async function invalidateRolePermsCache() {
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

class RoleService {
  async findAll() {
    return Role.findAll({
      order: [['createdAt', 'DESC']],
      include: [
        { association: 'department', attributes: ['id', 'name', 'slug'] },
        { association: 'permissions', attributes: ['id', 'name', 'slug', 'module'], through: { attributes: [] } },
      ],
    })
  }

  async findById(id) {
    const role = await Role.findByPk(id, {
      include: [
        { association: 'department', attributes: ['id', 'name', 'slug'] },
        { association: 'permissions', attributes: ['id', 'name', 'slug', 'module'], through: { attributes: [] } },
      ],
    })
    if (!role) throw new NotFoundError('Role')
    return role
  }

  async create(data) {
    const existing = await Role.findOne({ where: { slug: data.slug }, paranoid: false })
    if (existing) {
      if (!existing.deletedAt) throw new AppError(409, 'Role slug already exists')
      await RolePermission.destroy({ where: { roleId: existing.id } })
      await existing.destroy({ force: true })
    }

    const role = await Role.create({
      name: data.name, slug: data.slug, description: data.description || null, departmentId: data.departmentId,
    })

    if (data.permissionIds && data.permissionIds.length > 0) {
      const permissions = await Permission.findAll({ where: { id: data.permissionIds } })
      await role.setPermissions(permissions)
    }

    return this.findById(role.id)
  }

  async update(id, data) {
    const role = await Role.findByPk(id)
    if (!role) throw new NotFoundError('Role')

    await role.update({
      ...(data.name !== undefined && { name: data.name }),
      ...(data.description !== undefined && { description: data.description }),
      ...(data.departmentId !== undefined && { departmentId: data.departmentId }),
      ...(data.isActive !== undefined && { isActive: data.isActive }),
    })

    if (data.permissionIds) {
      const permissions = await Permission.findAll({ where: { id: data.permissionIds } })
      await role.setPermissions(permissions)
      await invalidateRolePermsCache()
    }

    return this.findById(role.id)
  }

  async delete(id) {
    const role = await Role.findByPk(id)
    if (!role) throw new NotFoundError('Role')
    const usersCount = await User.count({ where: { roleId: id } })
    if (usersCount > 0) {
      throw new AppError(409, `Cannot delete role: ${usersCount} user${usersCount > 1 ? 's are' : ' is'} still assigned to it`)
    }
    await role.setPermissions([])
    await role.destroy()
    await invalidateRolePermsCache()
  }

  async toggleStatus(id) {
    const role = await Role.findByPk(id)
    if (!role) throw new NotFoundError('Role')
    await role.update({ isActive: !role.isActive })
    await invalidateRolePermsCache()
    return this.findById(role.id)
  }
}

module.exports = { RoleService, roleService: new RoleService(), invalidateRolePermsCache }
