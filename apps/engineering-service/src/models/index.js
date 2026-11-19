const sequelize = require('../config/database')
const { registerPlantScopeHooks } = require('@aerospace/shared-utils')
const Product = require('./Product')
const Part = require('./Part')
const BOM = require('./BOM')
const EngineeringChangeNote = require('./EngineeringChangeNote')
const EngineeringChangeAction = require('./EngineeringChangeAction')
const ProcessDetail = require('./ProcessDetail')
const ProcessMachineMapping = require('./ProcessMachineMapping')

registerPlantScopeHooks(sequelize)

module.exports = {
  Product, Part, BOM, EngineeringChangeNote, EngineeringChangeAction, ProcessDetail, ProcessMachineMapping, sequelize,
}
module.exports.default = sequelize
