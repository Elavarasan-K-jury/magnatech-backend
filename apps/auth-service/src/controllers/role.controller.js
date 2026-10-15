const { roleService } = require('../services')
const { sendSuccess } = require('@aerospace/shared-utils')
const { Role } = require('../models')

class RoleController {
  async getOptions(_req, res, next) {
    try {
      const roles = await Role.findAll({ where: { isActive: true }, attributes: ['id', 'name', 'slug'], order: [['name', 'ASC']] })
      sendSuccess(res, roles)
    } catch (error) { next(error) }
  }

  async findAll(_req, res, next) {
    try { const roles = await roleService.findAll(); sendSuccess(res, roles) }
    catch (error) { next(error) }
  }

  async findById(req, res, next) {
    try { const role = await roleService.findById(req.params.id); sendSuccess(res, role) }
    catch (error) { next(error) }
  }

  async create(req, res, next) {
    try { const role = await roleService.create(req.body); sendSuccess(res, role, 'Role created', 201) }
    catch (error) { next(error) }
  }

  async update(req, res, next) {
    try { const role = await roleService.update(req.params.id, req.body); sendSuccess(res, role, 'Role updated') }
    catch (error) { next(error) }
  }

  async delete(req, res, next) {
    try { await roleService.delete(req.params.id); sendSuccess(res, null, 'Role deleted') }
    catch (error) { next(error) }
  }

  async toggleStatus(req, res, next) {
    try { const role = await roleService.toggleStatus(req.params.id); sendSuccess(res, role, 'Role status toggled') }
    catch (error) { next(error) }
  }
}

module.exports = { RoleController, roleController: new RoleController() }
