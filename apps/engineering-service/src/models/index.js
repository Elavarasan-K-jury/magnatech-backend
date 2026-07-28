const sequelize = require('../config/database')
const Product = require('./Product')
const Part = require('./Part')
const BOM = require('./BOM')
const EngineeringChangeNote = require('./EngineeringChangeNote')
const ProcessDetail = require('./ProcessDetail')
const ProcessMachineMapping = require('./ProcessMachineMapping')

module.exports = {
  Product, Part, BOM, EngineeringChangeNote, ProcessDetail, ProcessMachineMapping, sequelize,
}
module.exports.default = sequelize
