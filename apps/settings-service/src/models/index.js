const SupplierScope = require('./SupplierScope')
const CustomerSegment = require('./CustomerSegment')
const NameConfiguration = require('./NameConfiguration')
const MachineType = require('./MachineType')
const sequelize = require('../config/database')

module.exports = { SupplierScope, CustomerSegment, NameConfiguration, MachineType, sequelize }
module.exports.default = sequelize