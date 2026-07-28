const { DataTypes, Model } = require('sequelize')
const sequelize = require('../config/database')

class SaleInvoice extends Model {}

SaleInvoice.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    invoiceNumber: { type: DataTypes.STRING(100), allowNull: false, field: 'invoice_number' },
    date: { type: DataTypes.DATEONLY, allowNull: true, field: 'date' },
    customerName: { type: DataTypes.STRING(200), allowNull: false, field: 'customer_name' },
    workOrderBatchNumber: { type: DataTypes.STRING(100), allowNull: true, field: 'work_order_batch_number' },
    partNumberName: { type: DataTypes.STRING(200), allowNull: true, field: 'part_number_name' },
    quantity: { type: DataTypes.DECIMAL(15, 4), allowNull: true, field: 'quantity' },
    amount: { type: DataTypes.DECIMAL(15, 4), allowNull: true, field: 'amount' },
  },
  { sequelize, tableName: 'sale_invoices', paranoid: true }
)

module.exports = SaleInvoice
