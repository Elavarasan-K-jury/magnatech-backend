const { Permission } = require('../models')
const { Op } = require('sequelize')
const { AppError, NotFoundError } = require('@aerospace/shared-utils')
const { invalidateRolePermsCache } = require('./role.service')

const CRUD_ACTIONS = ['VIEW', 'CREATE', 'EDIT', 'DELETE']

class PermissionService {
  async findAll() {
    return Permission.findAll({ order: [['module', 'ASC'], ['name', 'ASC']] })
  }

  async getModules() {
    const rows = await Permission.findAll({ attributes: ['module'], raw: true })
    return [...new Set(rows.map((r) => r.module))].sort()
  }

  async getModulesWithActions() {
    const perms = await Permission.findAll({ order: [['module', 'ASC'], ['name', 'ASC']] })
    const map = {}
    for (const p of perms) {
      if (!map[p.module]) map[p.module] = { module: p.module, permissions: [] }
      map[p.module].permissions.push(p)
    }
    return Object.values(map)
  }

  async findById(id) {
    const permission = await Permission.findByPk(id)
    if (!permission) throw new NotFoundError('Permission')
    return permission
  }

  async create(data) {
    const existing = await Permission.findOne({ where: { slug: data.slug } })
    if (existing) throw new AppError(409, 'Permission slug already exists')
    const perm = await Permission.create({ name: data.name, slug: data.slug, description: data.description || null, module: data.module })
    await invalidateRolePermsCache()
    return perm
  }

  async createModuleSet(data) {
    const { module, actions, description } = data
    const selected = (actions || CRUD_ACTIONS).filter((a) => CRUD_ACTIONS.includes(a))
    if (selected.length === 0) throw new AppError(400, 'At least one action must be selected')
    await invalidateRolePermsCache()

    const slug = module.toUpperCase().replace(/[^A-Z0-9]+/g, '_').replace(/^_|_$/g, '')
    const created = []

    for (const action of selected) {
      const actionSlug = `${slug}_${action}`
      const [perm] = await Permission.findOrCreate({
        where: { slug: actionSlug },
        defaults: {
          name: `${module} ${action.charAt(0) + action.slice(1).toLowerCase()}`,
          slug: actionSlug,
          description: description || null,
          module,
        },
      })
      created.push(perm)
    }
    await invalidateRolePermsCache()
    return created
  }

  async update(id, data) {
    const permission = await Permission.findByPk(id)
    if (!permission) throw new NotFoundError('Permission')
    await permission.update({
      ...(data.name !== undefined && { name: data.name }),
      ...(data.description !== undefined && { description: data.description }),
      ...(data.module !== undefined && { module: data.module }),
      ...(data.isActive !== undefined && { isActive: data.isActive }),
    })
    await invalidateRolePermsCache()
    return permission
  }

  async delete(id) {
    const permission = await Permission.findByPk(id)
    if (!permission) throw new NotFoundError('Permission')
    await permission.destroy()
    await invalidateRolePermsCache()
  }

  async toggleStatus(id) {
    const permission = await Permission.findByPk(id)
    if (!permission) throw new NotFoundError('Permission')
    await permission.update({ isActive: !permission.isActive })
    await invalidateRolePermsCache()
    return permission
  }
}

module.exports = { PermissionService, permissionService: new PermissionService() }
