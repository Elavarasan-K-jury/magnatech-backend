const { DataTypes, Model } = require('sequelize')
const sequelize = require('../config/database')
class RejectionReturn extends Model {}
RejectionReturn.init({
  id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
  plantId: { type: DataTypes.UUID, allowNull: false, field: 'plant_id' },
  rejectionNo: { type: DataTypes.STRING(100), allowNull: false, field: 'rejection_no' },
  date: { type: DataTypes.DATEONLY, allowNull: true, field: 'date' },
  supplierName: { type: DataTypes.STRING(200), allowNull: false, field: 'supplier_name' },
  orderNumber: { type: DataTypes.STRING(100), allowNull: true, field: 'order_number' },
  dcReference: { type: DataTypes.STRING(100), allowNull: true, field: 'dc_reference' },
  partNumber: { type: DataTypes.STRING(200), allowNull: false, field: 'part_number' },
  unit: { type: DataTypes.STRING(50), allowNull: true },
  description: { type: DataTypes.STRING(500), allowNull: true, field: 'description' },
  quantityRejected: { type: DataTypes.DECIMAL(15, 4), allowNull: false, field: 'quantity_rejected' },
  reason: { type: DataTypes.STRING(500), allowNull: true, field: 'reason' },
  purchaseInwardLineId: { type: DataTypes.UUID, allowNull: true, field: 'purchase_inward_line_id' },
  returnStatus: { type: DataTypes.STRING(50), defaultValue: 'pending', field: 'return_status' },
}, { sequelize, tableName: 'rejection_returns', paranoid: true })
module.exports = RejectionReturn
