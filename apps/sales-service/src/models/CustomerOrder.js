const { DataTypes, Model } = require('sequelize')
const sequelize = require('../config/database')

class CustomerOrder extends Model {}

CustomerOrder.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    orderNumber: { type: DataTypes.STRING(100), allowNull: false, field: 'order_number' },
    date: { type: DataTypes.DATEONLY, allowNull: true, field: 'date' },
    customerName: { type: DataTypes.STRING(200), allowNull: false, field: 'customer_name' },
    partNumberName: { type: DataTypes.STRING(200), allowNull: true, field: 'part_number_name' },
    revision: { type: DataTypes.STRING(50), allowNull: true, field: 'revision' },
    quantity: { type: DataTypes.DECIMAL(15, 4), allowNull: true, field: 'quantity' },
    deliveryDate: { type: DataTypes.DATEONLY, allowNull: true, field: 'delivery_date' },
    invoiceNo: { type: DataTypes.STRING(100), allowNull: true, field: 'invoice_no' },
    dispatchedQuantity: { type: DataTypes.DECIMAL(15, 4), allowNull: true, field: 'dispatched_quantity' },
    dispatchDate: { type: DataTypes.DATEONLY, allowNull: true, field: 'dispatch_date' },
  },
  { sequelize, tableName: 'customer_orders', paranoid: true }
)

module.exports = CustomerOrder
