const { Op } = require('sequelize')
const { AppError, NotFoundError } = require('@aerospace/shared-utils')
const { Plant, User, UserPlantAssignment, sequelize } = require('../models')

function toDate(value) {
  if (!value) return null
  const date = value instanceof Date ? value : new Date(value)
  if (Number.isNaN(date.getTime())) throw new AppError(400, 'Invalid effective date')
  return date
}

function plantAccessPayload(access) {
  if (!access) return { plants: [], primaryPlantId: null, plantAssignments: [], scheduledPlantAssignments: [] }
  return {
    plants: (access.plants || []).map((plant) => ({
      id: plant.id,
      name: plant.name,
      code: plant.code,
      city: plant.city,
      state: plant.state,
      country: plant.country,
      isActive: plant.isActive,
      isHeadquarters: !!plant.isHeadquarters,
    })),
    primaryPlantId: access.primaryPlantId || null,
    plantAssignments: access.assignments || [],
    scheduledPlantAssignments: access.scheduledAssignments || [],
  }
}

function serializeAssignment(row) {
  return {
    id: row.id,
    plantId: row.plantId,
    plant: row.plant || undefined,
    isPrimary: !!row.isPrimary,
    status: row.status,
    validFrom: row.validFrom,
    validTo: row.validTo || null,
    transferGroupId: row.transferGroupId || null,
    reason: row.reason || null,
    assignedBy: row.assignedBy || null,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  }
}

class PlantAssignmentService {
  async assertPlants(plantIds = []) {
    const ids = [...new Set(plantIds.filter(Boolean))]
    if (ids.length === 0) return []
    const plants = await Plant.findAll({ where: { id: { [Op.in]: ids }, isActive: true } })
    if (plants.length !== ids.length) {
      throw new AppError(400, 'One or more selected plants are invalid or inactive')
    }
    return plants
  }

  async reconcile(userId, at = new Date()) {
    return sequelize.transaction(async (transaction) => {
      const [ended] = await UserPlantAssignment.update(
        { status: 'ended' },
        { where: { userId, status: 'active', validTo: { [Op.lte]: at } }, transaction }
      )
      const [expired] = await UserPlantAssignment.update(
        { status: 'cancelled' },
        { where: { userId, status: 'scheduled', validTo: { [Op.lte]: at } }, transaction }
      )
      const [activated] = await UserPlantAssignment.update(
        { status: 'active' },
        {
          where: {
            userId,
            status: 'scheduled',
            validFrom: { [Op.lte]: at },
            [Op.or]: [{ validTo: null }, { validTo: { [Op.gt]: at } }],
          },
          transaction,
        }
      )
      return { ended, expired, activated }
    })
  }

  async getUserPlantAccess(userId, at = new Date()) {
    const user = await User.findByPk(userId)
    if (!user) throw new NotFoundError('User')

    await this.reconcile(userId, at)

    const rows = await UserPlantAssignment.findAll({
      where: { userId },
      include: [{ association: 'plant', required: false }],
      order: [['validFrom', 'ASC']],
    })

    const current = rows.filter((row) => {
      const from = new Date(row.validFrom)
      const to = row.validTo ? new Date(row.validTo) : null
      return from <= at && (!to || to > at) && row.plant?.isActive !== false
    })
    const scheduled = rows.filter((row) => row.status === 'scheduled' && new Date(row.validFrom) > at)

    const plantIds = current.map((row) => row.plantId)
    const primary = current.find((row) => row.isPrimary) || current[0]

    return {
      plants: current.map((row) => row.plant).filter(Boolean),
      plantIds,
      primaryPlantId: primary?.plantId || null,
      assignments: rows.map(serializeAssignment),
      scheduledAssignments: scheduled.map(serializeAssignment),
    }
  }

  async setInitialPlants(userId, { plantIds = [], primaryPlantId = null, actorId = null } = {}) {
    const ids = [...new Set(plantIds.filter(Boolean))]
    if (ids.length === 0) return this.getUserPlantAccess(userId)
    await this.assertPlants(ids)

    if (primaryPlantId && !ids.includes(primaryPlantId)) {
      throw new AppError(400, 'Primary plant must be one of the assigned plants')
    }
    const primary = primaryPlantId || ids[0]
    const now = new Date()

    await UserPlantAssignment.bulkCreate(
      ids.map((plantId) => ({
        userId,
        plantId,
        isPrimary: plantId === primary,
        status: 'active',
        validFrom: now,
        assignedBy: actorId,
      }))
    )

    return this.getUserPlantAccess(userId)
  }

  async transferPlants(userId, { plantIds = [], primaryPlantId = null, effectiveAt = null, reason = null, actorId = null } = {}) {
    const user = await User.findByPk(userId)
    if (!user) throw new NotFoundError('User')

    const ids = [...new Set(plantIds.filter(Boolean))]
    if (ids.length === 0) throw new AppError(400, 'At least one plant is required')
    await this.assertPlants(ids)

    if (primaryPlantId && !ids.includes(primaryPlantId)) {
      throw new AppError(400, 'Primary plant must be one of the assigned plants')
    }

    const now = new Date()
    const requestedAt = toDate(effectiveAt)
    const effective = !requestedAt || requestedAt <= now ? now : requestedAt
    const immediate = effective.getTime() <= now.getTime() + 1000
    const primary = primaryPlantId || ids[0]
    const transferGroupId = require('crypto').randomUUID()

    await sequelize.transaction(async (transaction) => {
      const current = await UserPlantAssignment.findAll({
        where: {
          userId,
          validFrom: { [Op.lte]: now },
          [Op.or]: [{ validTo: null }, { validTo: { [Op.gt]: now } }],
        },
        transaction,
        lock: transaction.LOCK.UPDATE,
      })

      await UserPlantAssignment.update(
        { status: 'cancelled', validTo: now },
        {
          where: {
            userId,
            validFrom: { [Op.gt]: now },
            status: 'scheduled',
          },
          transaction,
        }
      )

      if (immediate) {
        await UserPlantAssignment.update(
          { status: 'ended', validTo: now },
          { where: { id: { [Op.in]: current.map((row) => row.id) } }, transaction }
        )
      } else {
        await UserPlantAssignment.update(
          { validTo: effective },
          { where: { id: { [Op.in]: current.map((row) => row.id) } }, transaction }
        )
      }

      await UserPlantAssignment.bulkCreate(
        ids.map((plantId) => ({
          userId,
          plantId,
          isPrimary: plantId === primary,
          status: immediate ? 'active' : 'scheduled',
          validFrom: effective,
          validTo: null,
          transferGroupId,
          reason: reason || null,
          assignedBy: actorId,
        })),
        { transaction }
      )
    })

    return this.getUserPlantAccess(userId)
  }

  async cancelScheduledTransfer(userId) {
    const now = new Date()
    await sequelize.transaction(async (transaction) => {
      const scheduled = await UserPlantAssignment.findAll({
        where: { userId, validFrom: { [Op.gt]: now }, status: 'scheduled' },
        transaction,
        lock: transaction.LOCK.UPDATE,
      })
      if (scheduled.length === 0) return

      await UserPlantAssignment.update(
        { status: 'cancelled', validTo: now },
        { where: { id: { [Op.in]: scheduled.map((row) => row.id) } }, transaction }
      )
      await UserPlantAssignment.update(
        { validTo: null },
        {
          where: {
            userId,
            validFrom: { [Op.lte]: now },
            validTo: { [Op.gt]: now },
            status: 'active',
          },
          transaction,
        }
      )
    })

    return this.getUserPlantAccess(userId)
  }
}

module.exports = { PlantAssignmentService, plantAssignmentService: new PlantAssignmentService(), plantAccessPayload, serializeAssignment }
