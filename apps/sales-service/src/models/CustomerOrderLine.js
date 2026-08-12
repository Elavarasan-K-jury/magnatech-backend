const { DataTypes, Model } = require('sequelize')
const sequelize = require('../config/database')

class CustomerOrderLine extends Model {}

CustomerOrderLine.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    customerOrderId: { type: DataTypes.UUID, allowNull: false, field: 'customer_order_id' },
    productId: { type: DataTypes.STRING(100), allowNull: true, field: 'product_id' },
    productNoName: { type: DataTypes.STRING(200), allowNull: false, field: 'product_no_name' },
    quantity: { type: DataTypes.DECIMAL(15, 4), allowNull: true, field: 'quantity' },
  },
  { sequelize, tableName: 'customer_order_lines', paranoid: true }
)

module.exports = CustomerOrderLine