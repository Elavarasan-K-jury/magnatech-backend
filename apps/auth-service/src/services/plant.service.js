const { Op } = require('sequelize')
const { AppError, NotFoundError } = require('@aerospace/shared-utils')
const { Plant, User, UserPlantAssignment, sequelize } = require('../models')
const { config } = require('../config')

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
    if (config.features?.multiLevelOrg === false) {
      const plant = await this.ensureDefaultPlant()
      return plant ? [plant] : []
    }
    return Plant.findAll({
      where: { isActive: true },
      attributes: ['id', 'name', 'code', 'city', 'state', 'country', 'isActive', 'isHeadquarters'],
      order: [['isHeadquarters', 'DESC'], ['name', 'ASC']],
    })
  }

  /**
   * Resolve the one plant used in single-facility mode.
   * Priority: configured code -> headquarters -> oldest active plant.
   */
  async getDefaultPlant() {
    const configuredCode = normalizeCode(process.env.DEFAULT_PLANT_CODE)
    if (configuredCode) {
      const byCode = await Plant.findOne({
        where: { code: configuredCode, isActive: true },
        order: [['createdAt', 'ASC']],
      })
      if (byCode) return byCode
    }

    const headquarters = await Plant.findOne({
      where: { isHeadquarters: true, isActive: true },
      order: [['createdAt', 'ASC']],
    })
    if (headquarters) return headquarters

    return Plant.findOne({ where: { isActive: true }, order: [['createdAt', 'ASC']] })
  }

  /** Create the fallback plant when a single-facility install has none. */
  async ensureDefaultPlant() {
    const existing = await this.getDefaultPlant()
    if (existing) return existing

    const code = normalizeCode(process.env.DEFAULT_PLANT_CODE) || 'MAIN'
    const name = String(process.env.DEFAULT_PLANT_NAME || 'Main Plant').trim() || 'Main Plant'
    const [plant] = await Plant.findOrCreate({
      where: { code },
      defaults: { name, code, isActive: true, isHeadquarters: true },
    })

    // A previously deactivated fallback plant must still be usable in
    // single-facility mode; assertPlants() rejects inactive plants.
    if (!plant.isActive || !plant.isHeadquarters) {
      await plant.update({ isActive: true, isHeadquarters: true })
    }
    return plant
  }

  /**
   * Give users who have no active plant assignment the default plant. This is
   * what keeps single-facility installs readable after the flag is disabled.
   */
  async backfillDefaultPlant(defaultPlant = null) {
    const plant = defaultPlant || await this.ensureDefaultPlant()
    if (!plant) return { plant: null, backfilled: 0 }

    const users = await User.findAll({ attributes: ['id'] })
    const now = new Date()
    // Count scheduled transfers too: a user waiting for a future plant must
    // not be given an extra default assignment that would survive re-enabling
    // multi-plant mode.
    const currentRows = await UserPlantAssignment.findAll({
      where: {
        status: { [Op.in]: ['active', 'scheduled'] },
        [Op.or]: [{ validTo: null }, { validTo: { [Op.gt]: now } }],
      },
      attributes: ['userId'],
    })
    const assigned = new Set(currentRows.map((row) => row.userId))
    const missing = users.filter((user) => !assigned.has(user.id))

    if (missing.length > 0) {
      await UserPlantAssignment.bulkCreate(missing.map((user) => ({
        userId: user.id,
        plantId: plant.id,
        isPrimary: true,
        status: 'active',
        validFrom: new Date(),
      })))
    }

    return { plant, backfilled: missing.length }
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
