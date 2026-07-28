const { DataTypes, Model } = require('sequelize')
const sequelize = require('../config/database')

class PurchaseOrderTerm extends Model {}

PurchaseOrderTerm.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    text: { type: DataTypes.TEXT, allowNull: false },
    isDefault: { type: DataTypes.BOOLEAN, defaultValue: false, field: 'is_default' },
    isActive: { type: DataTypes.BOOLEAN, defaultValue: true, field: 'is_active' },
  },
  { sequelize, tableName: 'purchase_order_terms', timestamps: true, paranoid: false }
)

module.exports = PurchaseOrderTerm
