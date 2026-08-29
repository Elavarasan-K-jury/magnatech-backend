const SupplierScope = require('./SupplierScope')
const CustomerSegment = require('./CustomerSegment')
const NameConfiguration = require('./NameConfiguration')
const sequelize = require('../config/database')

module.exports = { SupplierScope, CustomerSegment, NameConfiguration, sequelize }
module.exports.default = sequelize