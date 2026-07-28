const sequelize = require('../config/database')
const SalesCustomer = require('./SalesCustomer')
const Quotation = require('./Quotation')
const CustomerOrder = require('./CustomerOrder')
const WorkOrder = require('./WorkOrder')
const SaleInvoice = require('./SaleInvoice')

module.exports = {
  SalesCustomer, Quotation, CustomerOrder, WorkOrder, SaleInvoice, sequelize,
}
module.exports.default = sequelize
