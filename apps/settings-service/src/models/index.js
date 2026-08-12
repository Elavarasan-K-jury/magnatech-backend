const SupplierScope = require('./SupplierScope')
const CustomerSegment = require('./CustomerSegment')
const sequelize = require('../config/database')

module.exports = { SupplierScope, CustomerSegment, sequelize }
module.exports.default = sequelize