const SupplierScope = require('./SupplierScope')
const CustomerSegment = require('./CustomerSegment')
const NameConfiguration = require('./NameConfiguration')
const MachineType = require('./MachineType')
const Company = require('./Company')
const SkillMatrixField = require('./SkillMatrixField')
const DataWipe = require('./DataWipe')
const sequelize = require('../config/database')

module.exports = { SupplierScope, CustomerSegment, NameConfiguration, MachineType, Company, SkillMatrixField, DataWipe, sequelize }
module.exports.default = sequelize