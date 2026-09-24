const sequelize = require('../config/database')
const SalesCustomer = require('./SalesCustomer')
const Quotation = require('./Quotation')
const QuotationLine = require('./QuotationLine')
const CustomerOrder = require('./CustomerOrder')
const CustomerOrderLine = require('./CustomerOrderLine')
const WorkOrder = require('./WorkOrder')
const SaleInvoice = require('./SaleInvoice')
const SaleInvoiceLine = require('./SaleInvoiceLine')

Quotation.hasMany(QuotationLine, { foreignKey: 'quotationId', as: 'lines', onDelete: 'CASCADE' })
QuotationLine.belongsTo(Quotation, { foreignKey: 'quotationId' })

CustomerOrder.hasMany(CustomerOrderLine, { foreignKey: 'customerOrderId', as: 'lines', onDelete: 'CASCADE' })
CustomerOrderLine.belongsTo(CustomerOrder, { foreignKey: 'customerOrderId' })

SaleInvoice.hasMany(SaleInvoiceLine, { foreignKey: 'saleInvoiceId', as: 'lines', onDelete: 'CASCADE' })
SaleInvoiceLine.belongsTo(SaleInvoice, { foreignKey: 'saleInvoiceId' })

module.exports = {
  SalesCustomer, Quotation, QuotationLine, CustomerOrder, CustomerOrderLine, WorkOrder, SaleInvoice, SaleInvoiceLine, sequelize,
}
module.exports.default = sequelize