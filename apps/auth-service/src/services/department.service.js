const { Department } = require('../models')
const { AppError, NotFoundError } = require('@aerospace/shared-utils')

class DepartmentService {
  async findAll() {
    return Department.findAll({ order: [['createdAt', 'DESC']] })
  }

  async findById(id) {
    const department = await Department.findByPk(id)
    if (!department) throw new NotFoundError('Department')
    return department
  }

  async create(data) {
    const existing = await Department.findOne({ where: { slug: data.slug } })
    if (existing) throw new AppError(409, 'Department slug already exists')
    return Department.create({ name: data.name, slug: data.slug, description: data.description || null })
  }

  async update(id, data) {
    const department = await Department.findByPk(id)
    if (!department) throw new NotFoundError('Department')
    await department.update({
      ...(data.name !== undefined && { name: data.name }),
      ...(data.description !== undefined && { description: data.description }),
      ...(data.isActive !== undefined && { isActive: data.isActive }),
    })
    return department
  }

  async delete(id) {
    const department = await Department.findByPk(id)
    if (!department) throw new NotFoundError('Department')
    await department.destroy()
  }

  async toggleStatus(id) {
    const department = await Department.findByPk(id)
    if (!department) throw new NotFoundError('Department')
    await department.update({ isActive: !department.isActive })
    return department
  }
}

module.exports = { DepartmentService, departmentService: new DepartmentService() }
