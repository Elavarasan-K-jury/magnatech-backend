const { permissionService } = require('../services')
const { sendSuccess } = require('@aerospace/shared-utils')

class PermissionController {
  async findAll(_req, res, next) {
    try { const permissions = await permissionService.findAll(); sendSuccess(res, permissions) }
    catch (error) { next(error) }
  }

  async getModules(_req, res, next) {
    try { const modules = await permissionService.getModules(); sendSuccess(res, modules) }
    catch (error) { next(error) }
  }

  async findById(req, res, next) {
    try { const permission = await permissionService.findById(req.params.id); sendSuccess(res, permission) }
    catch (error) { next(error) }
  }

  async create(req, res, next) {
    try { const permission = await permissionService.create(req.body); sendSuccess(res, permission, 'Permission created', 201) }
    catch (error) { next(error) }
  }

  async createModuleSet(req, res, next) {
    try { const permissions = await permissionService.createModuleSet(req.body); sendSuccess(res, permissions, 'Permissions created', 201) }
    catch (error) { next(error) }
  }

  async getModulesWithActions(_req, res, next) {
    try { const modules = await permissionService.getModulesWithActions(); sendSuccess(res, modules) }
    catch (error) { next(error) }
  }

  async update(req, res, next) {
    try { const permission = await permissionService.update(req.params.id, req.body); sendSuccess(res, permission, 'Permission updated') }
    catch (error) { next(error) }
  }

  async delete(req, res, next) {
    try { await permissionService.delete(req.params.id); sendSuccess(res, null, 'Permission deleted') }
    catch (error) { next(error) }
  }

  async toggleStatus(req, res, next) {
    try { const permission = await permissionService.toggleStatus(req.params.id); sendSuccess(res, permission, 'Permission status toggled') }
    catch (error) { next(error) }
  }
}

module.exports = { PermissionController, permissionController: new PermissionController() }
