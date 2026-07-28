const { DataTypes, Model } = require('sequelize')
const sequelize = require('../config/database')

class PurchaseOrderLine extends Model {}

PurchaseOrderLine.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    purchaseOrderId: { type: DataTypes.UUID, allowNull: false, field: 'purchase_order_id' },
    description: { type: DataTypes.TEXT, allowNull: true },
    quantity: { type: DataTypes.DECIMAL(15, 4), allowNull: false },
    unitPrice: { type: DataTypes.DECIMAL(15, 4), allowNull: true, field: 'unit_price' },
    discount: { type: DataTypes.DECIMAL(15, 4), allowNull: true, defaultValue: 0 },
  },
  { sequelize, tableName: 'purchase_order_lines', paranoid: true }
)

module.exports = PurchaseOrderLine
