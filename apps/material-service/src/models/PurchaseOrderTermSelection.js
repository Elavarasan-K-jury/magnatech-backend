const { DataTypes, Model } = require('sequelize')
const sequelize = require('../config/database')

class PurchaseOrderTermSelection extends Model {}

PurchaseOrderTermSelection.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    plantId: { type: DataTypes.UUID, allowNull: false, field: 'plant_id' },
    purchaseOrderId: { type: DataTypes.UUID, allowNull: false, field: 'purchase_order_id' },
    termId: { type: DataTypes.UUID, allowNull: false, field: 'term_id' },
    isChecked: { type: DataTypes.BOOLEAN, defaultValue: true, field: 'is_checked' },
  },
  { sequelize, tableName: 'purchase_order_term_selections', timestamps: true, updatedAt: false }
)

module.exports = PurchaseOrderTermSelection
