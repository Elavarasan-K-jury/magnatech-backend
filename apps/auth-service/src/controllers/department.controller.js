const { departmentService } = require('../services')
const { sendSuccess } = require('@aerospace/shared-utils')
const { Department } = require('../models')

class DepartmentController {
  async getOptions(_req, res, next) {
    try {
      const departments = await Department.findAll({ where: { isActive: true }, attributes: ['id', 'name', 'slug'], order: [['name', 'ASC']] })
      sendSuccess(res, departments)
    } catch (error) { next(error) }
  }

  async findAll(_req, res, next) {
    try { const departments = await departmentService.findAll(); sendSuccess(res, departments) }
    catch (error) { next(error) }
  }

  async findById(req, res, next) {
    try { const department = await departmentService.findById(req.params.id); sendSuccess(res, department) }
    catch (error) { next(error) }
  }

  async create(req, res, next) {
    try { const department = await departmentService.create(req.body); sendSuccess(res, department, 'Department created', 201) }
    catch (error) { next(error) }
  }

  async update(req, res, next) {
    try { const department = await departmentService.update(req.params.id, req.body); sendSuccess(res, department, 'Department updated') }
    catch (error) { next(error) }
  }

  async delete(req, res, next) {
    try { await departmentService.delete(req.params.id); sendSuccess(res, null, 'Department deleted') }
    catch (error) { next(error) }
  }

  async toggleStatus(req, res, next) {
    try { const department = await departmentService.toggleStatus(req.params.id); sendSuccess(res, department, 'Department status toggled') }
    catch (error) { next(error) }
  }
}

module.exports = { DepartmentController, departmentController: new DepartmentController() }
