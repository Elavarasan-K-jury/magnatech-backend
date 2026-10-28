const { Permission } = require('../models')
const { Op } = require('sequelize')
const { AppError, NotFoundError } = require('@aerospace/shared-utils')
const { invalidateRolePermsCache } = require('./role.service')
const { invalidatePermissionTree } = require('../utils/permission-tree')

const CRUD_ACTIONS = ['VIEW', 'CREATE', 'EDIT', 'DELETE']

const ACTION_WORDS = { VIEW: 'View', CREATE: 'Add', EDIT: 'Edit', DELETE: 'Delete' }

function actionWord(action) {
  return ACTION_WORDS[action] || action.charAt(0) + action.slice(1).toLowerCase()
}

class PermissionService {
  async findAll() {
    return Permission.findAll({ order: [['module', 'ASC'], ['name', 'ASC']] })
  }

  async getModules() {
    const rows = await Permission.findAll({ attributes: ['module'], raw: true })
    return [...new Set(rows.map((r) => r.module))].sort()
  }

  async resolveHeadline(value) {
    if (!value) return null
    return Permission.findOne({
      where: { scope: 'headline', [Op.or]: [{ slug: value }, { module: value }, { name: value }] },
    })
  }

  async getModulesWithActions() {
    // The role picker mirrors the sidebar exactly: only curated-tree slugs
    // (from seed-permissions HEADLINES + ALL_ACCESS) are grantable. Legacy or
    // ad-hoc permissions stay manageable on the Permissions page but never
    // appear as extra options here.
    const { ALL_PERMISSIONS } = require('../utils/seed-permissions')
    const curatedSlugs = new Set(ALL_PERMISSIONS.map((p) => p.slug))
    curatedSlugs.add('ALL_ACCESS')

    const allPerms = await Permission.findAll({ order: [['module', 'ASC'], ['name', 'ASC']] })
    const perms = allPerms.filter((p) => curatedSlugs.has(p.slug))

    const headlineById = new Map()
    const headlineByModule = new Map()
    for (const p of perms) {
      if (p.scope === 'headline') {
        headlineById.set(p.id, p)
        headlineByModule.set(p.module, p)
      }
    }

    const groups = new Map()
    const ensureGroup = (headline, moduleLabel) => {
      const key = headline ? headline.id : `module:${moduleLabel}`
      if (!groups.has(key)) {
        groups.set(key, {
          headline: headline
            ? {
                id: headline.id,
                slug: headline.slug,
                name: headline.name,
                module: headline.module,
                description: headline.description,
                isActive: headline.isActive,
                scope: 'headline',
              }
            : null,
          module: moduleLabel,
          features: [],
          _featureIndex: new Map(),
        })
      }
      return groups.get(key)
    }

    for (const p of perms) {
      if (p.scope === 'headline') continue
      const headline = (p.parentId && headlineById.get(p.parentId)) || headlineByModule.get(p.module) || null
      const group = ensureGroup(headline, p.module)
      const featureLabel = p.feature || p.module
      let feature = group._featureIndex.get(featureLabel)
      if (!feature) {
        feature = { feature: featureLabel, module: p.module, permissions: [] }
        group._featureIndex.set(featureLabel, feature)
        group.features.push(feature)
      }
      feature.permissions.push(p)
    }

    return [...groups.values()].map(({ _featureIndex, ...group }) => group)
  }

  async findById(id) {
    const permission = await Permission.findByPk(id)
    if (!permission) throw new NotFoundError('Permission')
    return permission
  }

  async create(data) {
    const existing = await Permission.findOne({ where: { slug: data.slug } })
    if (existing) throw new AppError(409, 'Permission slug already exists')

    const headline = await this.resolveHeadline(data.headline || data.module)
    const perm = await Permission.create({
      name: data.name,
      slug: data.slug,
      description: data.description || null,
      module: headline ? headline.module : data.module,
      feature: data.feature || null,
      scope: 'feature',
      parentId: headline ? headline.id : null,
    })
    invalidatePermissionTree()
    await invalidateRolePermsCache()
    return perm
  }

  async createModuleSet(data) {
    const { module, actions, description, headline } = data
    const selected = (actions || CRUD_ACTIONS).filter((a) => CRUD_ACTIONS.includes(a))
    if (selected.length === 0) throw new AppError(400, 'At least one action must be selected')
    await invalidateRolePermsCache()

    const headlineRow = await this.resolveHeadline(headline)
    const featureLabel = module
    const sectionLabel = headlineRow ? headlineRow.module : module

    const slug = featureLabel.toUpperCase().replace(/[^A-Z0-9]+/g, '_').replace(/^_|_$/g, '')
    const created = []

    for (const action of selected) {
      const actionSlug = `${slug}_${action}`
      const word = actionWord(action)
      const label = featureLabel.toLowerCase().endsWith(word.toLowerCase()) ? featureLabel : `${featureLabel} ${word}`
      const [perm] = await Permission.findOrCreate({
        where: { slug: actionSlug },
        defaults: {
          name: `${sectionLabel} / ${label}`.slice(0, 100),
          slug: actionSlug,
          description: description || null,
          module: sectionLabel,
          feature: featureLabel,
          scope: 'feature',
          parentId: headlineRow ? headlineRow.id : null,
        },
      })
      created.push(perm)
    }
    invalidatePermissionTree()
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
      ...(data.feature !== undefined && { feature: data.feature }),
      ...(data.isActive !== undefined && { isActive: data.isActive }),
    })
    invalidatePermissionTree()
    await invalidateRolePermsCache()
    return permission
  }

  async delete(id) {
    const permission = await Permission.findByPk(id)
    if (!permission) throw new NotFoundError('Permission')
    if (permission.scope === 'headline') {
      const children = await Permission.count({ where: { parentId: permission.id } })
      if (children > 0) throw new AppError(409, 'This section still contains features. Remove them first.')
    }
    await permission.destroy()
    invalidatePermissionTree()
    await invalidateRolePermsCache()
  }

  async toggleStatus(id) {
    const permission = await Permission.findByPk(id)
    if (!permission) throw new NotFoundError('Permission')
    await permission.update({ isActive: !permission.isActive })
    invalidatePermissionTree()
    await invalidateRolePermsCache()
    return permission
  }
}

module.exports = { PermissionService, permissionService: new PermissionService() }
