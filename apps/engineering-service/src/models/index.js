const sequelize = require('../config/database')
const Product = require('./Product')
const Part = require('./Part')
const BOM = require('./BOM')
const EngineeringChangeNote = require('./EngineeringChangeNote')
const EngineeringChangeAction = require('./EngineeringChangeAction')
const ProcessDetail = require('./ProcessDetail')
const ProcessMachineMapping = require('./ProcessMachineMapping')

module.exports = {
  Product, Part, BOM, EngineeringChangeNote, EngineeringChangeAction, ProcessDetail, ProcessMachineMapping, sequelize,
}
module.exports.default = sequelize
