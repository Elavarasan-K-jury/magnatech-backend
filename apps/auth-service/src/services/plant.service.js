const { Op } = require('sequelize')
const { AppError, NotFoundError } = require('@aerospace/shared-utils')
const { Plant, UserPlantAssignment, sequelize } = require('../models')

function normalizeCode(code) {
  return String(code || '').trim().toUpperCase()
}

class PlantService {
  async findAll(query = {}) {
    const where = {}
    if (query.isActive !== undefined && query.isActive !== '') where.isActive = query.isActive === 'true'
    if (query.search) {
      where[Op.or] = [
        { name: { [Op.iLike]: `%${query.search}%` } },
        { code: { [Op.iLike]: `%${query.search}%` } },
        { city: { [Op.iLike]: `%${query.search}%` } },
      ]
    }

    const page = parseInt(query.page, 10) || 1
    const limit = Math.min(parseInt(query.limit, 10) || 100, 200)
    const offset = (page - 1) * limit

    const { rows, count } = await Plant.findAndCountAll({
      where,
      order: [['isHeadquarters', 'DESC'], ['isActive', 'DESC'], ['name', 'ASC']],
      limit,
      offset,
    })

    return { plants: rows, total: count, page, limit }
  }

  async findOptions() {
    return Plant.findAll({
      where: { isActive: true },
      attributes: ['id', 'name', 'code', 'city', 'state', 'country', 'isActive', 'isHeadquarters'],
      order: [['isHeadquarters', 'DESC'], ['name', 'ASC']],
    })
  }

  async findById(id) {
    const plant = await Plant.findByPk(id)
    if (!plant) throw new NotFoundError('Plant')
    return plant
  }

  async create(data) {
    const code = normalizeCode(data.code)
    if (!code) throw new AppError(400, 'Plant code is required')
    const existing = await Plant.findOne({ where: { code }, paranoid: false })
    if (existing) throw new AppError(409, 'Plant code already exists')

    return sequelize.transaction(async (transaction) => {
      if (data.isHeadquarters) {
        await Plant.update(
          { isHeadquarters: false },
          { where: { isHeadquarters: true }, transaction }
        )
      }
      return Plant.create({ ...data, code, isHeadquarters: !!data.isHeadquarters }, { transaction })
    })
  }

  async update(id, data) {
    const plant = await this.findById(id)
    const updates = { ...data }
    if (data.code !== undefined) {
      const code = normalizeCode(data.code)
      if (!code) throw new AppError(400, 'Plant code is required')
      if (code !== plant.code) throw new AppError(409, 'Plant code cannot be changed after creation')
      updates.code = code
    }

    return sequelize.transaction(async (transaction) => {
      if (data.isHeadquarters === true && !plant.isHeadquarters) {
        await Plant.update(
          { isHeadquarters: false },
          { where: { isHeadquarters: true, id: { [Op.ne]: id } }, transaction }
        )
      }
      await plant.update(updates, { transaction })
      return plant
    })
  }

  async toggleStatus(id) {
    const plant = await this.findById(id)
    if (plant.isActive && plant.isHeadquarters) {
      const otherHeadquarters = await Plant.count({
        where: { isHeadquarters: true, isActive: true, id: { [Op.ne]: id } },
      })
      if (otherHeadquarters === 0) {
        throw new AppError(409, 'Select another headquarters before deactivating this plant')
      }
    }
    await plant.update({ isActive: !plant.isActive })
    return plant
  }

  async delete(id) {
    const plant = await this.findById(id)
    const assignments = await UserPlantAssignment.count({ where: { plantId: id } })
    if (assignments > 0) {
      throw new AppError(409, 'Plant has assigned users. Deactivate it instead of deleting.')
    }
    if (plant.isHeadquarters) {
      const otherHeadquarters = await Plant.count({
        where: { isHeadquarters: true, isActive: true, id: { [Op.ne]: id } },
      })
      if (otherHeadquarters === 0) {
        throw new AppError(409, 'Select another headquarters before deleting this plant')
      }
    }
    await plant.destroy()
    return { id }
  }
}

module.exports = { PlantService, plantService: new PlantService() }
