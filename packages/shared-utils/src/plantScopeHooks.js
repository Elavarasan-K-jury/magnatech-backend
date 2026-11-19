'use strict'

const { AppError } = require('./errors')
const { getPlantContext } = require('./plantContext')

const NO_PLANT_ID = '00000000-0000-0000-0000-000000000000'

function hasPlantColumn(model) {
  return Boolean(model?.rawAttributes?.plantId)
}

function currentScope() {
  const context = getPlantContext()
  if (!context) return null
  if (context.allPlants) return undefined
  return context.plantId || NO_PLANT_ID
}

function registerPlantScopeHooks(sequelize) {
  const mergeWhere = (target, plantId) => {
    const filter = { plantId }
    if (!target || typeof target !== 'object' || Array.isArray(target)) {
      return target ? { [sequelize.constructor.Op.and]: [target, filter] } : filter
    }
    return { ...target, ...filter }
  }

  const applyFind = function applyFind(options) {
    if (!options || options.bypassPlantScope) return
    if (!hasPlantColumn(this)) return
    const plantId = currentScope()
    if (plantId === null || plantId === undefined) return
    options.where = mergeWhere(options.where, plantId)
  }

  const applyBulk = function applyBulk(options) {
    if (!options || options.bypassPlantScope) return
    if (!hasPlantColumn(this)) return
    const plantId = currentScope()
    if (plantId === null || plantId === undefined) return
    if (plantId === NO_PLANT_ID) throw new AppError(400, 'Select a plant before continuing')
    const plantFilter = { plant_id: plantId }
    if (!options.where || typeof options.where !== 'object' || Array.isArray(options.where)) {
      options.where = options.where
        ? { [sequelize.constructor.Op.and]: [options.where, plantFilter] }
        : plantFilter
    } else {
      options.where = { ...options.where, ...plantFilter }
    }
  }

  const applyCreate = function applyCreate(instance) {
    if (!hasPlantColumn(instance?.constructor)) return
    const context = getPlantContext()
    if (!context) return
    if (!context.plantId) throw new AppError(400, 'Select a plant before continuing')
    instance.setDataValue('plantId', context.plantId)
  }

  const applyBulkCreate = function applyBulkCreate(instances) {
    for (const instance of instances || []) applyCreate(instance)
  }

  sequelize.addHook('beforeFind', applyFind)
  sequelize.addHook('beforeCount', applyFind)
  sequelize.addHook('beforeBulkUpdate', applyBulk)
  sequelize.addHook('beforeBulkDestroy', applyBulk)
  sequelize.addHook('beforeValidate', applyCreate)
  sequelize.addHook('beforeCreate', applyCreate)
  sequelize.addHook('beforeBulkCreate', applyBulkCreate)
}

module.exports = { registerPlantScopeHooks, NO_PLANT_ID }
