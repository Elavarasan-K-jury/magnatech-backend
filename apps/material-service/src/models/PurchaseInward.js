const { DataTypes, Model } = require('sequelize')
const sequelize = require('../config/database')

class PurchaseInward extends Model {}

PurchaseInward.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    purchaseOrderId: { type: DataTypes.UUID, allowNull: false, field: 'purchase_order_id' },
    supplierId: { type: DataTypes.UUID, allowNull: true, field: 'supplier_id' },
    supplierName: { type: DataTypes.STRING(200), allowNull: false, field: 'supplier_name' },
    orderNumber: { type: DataTypes.STRING(100), allowNull: false, field: 'order_number' },
    dcReference: { type: DataTypes.STRING(100), allowNull: true, field: 'dc_reference' },
    dcDate: { type: DataTypes.DATEONLY, allowNull: true, field: 'dc_date' },
    status: { type: DataTypes.STRING(20), defaultValue: 'open', field: 'status' },
    notes: { type: DataTypes.TEXT, allowNull: true },
  },
  { sequelize, tableName: 'purchase_inwards', paranoid: true }
)

module.exports = PurchaseInward