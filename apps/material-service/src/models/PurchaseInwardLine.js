const { DataTypes, Model } = require('sequelize')
const sequelize = require('../config/database')

class PurchaseInwardLine extends Model {}

PurchaseInwardLine.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    plantId: { type: DataTypes.UUID, allowNull: false, field: 'plant_id' },
    purchaseInwardId: { type: DataTypes.UUID, allowNull: false, field: 'purchase_inward_id' },
    purchaseOrderLineId: { type: DataTypes.UUID, allowNull: true, field: 'purchase_order_line_id' },
    partNumber: { type: DataTypes.STRING(100), allowNull: true, field: 'part_number' },
    description: { type: DataTypes.TEXT, allowNull: true },
    revision: { type: DataTypes.STRING(50), allowNull: true },
    quantityOrdered: { type: DataTypes.DECIMAL(15, 4), allowNull: true, field: 'quantity_ordered' },
    quantityReceived: { type: DataTypes.DECIMAL(15, 4), allowNull: false, field: 'quantity_received' },
    unit: { type: DataTypes.STRING(50), allowNull: true },
    requiredDate: { type: DataTypes.DATEONLY, allowNull: true, field: 'required_date' },
    inspectionStatus: { type: DataTypes.STRING(20), allowNull: false, defaultValue: 'pending', field: 'inspection_status' },
    quantityAccepted: { type: DataTypes.DECIMAL(15, 4), allowNull: true, field: 'quantity_accepted' },
    quantityRejected: { type: DataTypes.DECIMAL(15, 4), allowNull: true, field: 'quantity_rejected' },
    rejectionReason: { type: DataTypes.STRING(500), allowNull: true, field: 'rejection_reason' },
    inspectedBy: { type: DataTypes.STRING(100), allowNull: true, field: 'inspected_by' },
    inspectedAt: { type: DataTypes.DATE, allowNull: true, field: 'inspected_at' },
    quantityReturned: { type: DataTypes.DECIMAL(15, 4), allowNull: true, field: 'quantity_returned' },
    returnDenote: { type: DataTypes.STRING(100), allowNull: true, field: 'return_denote' },
    returnedAt: { type: DataTypes.DATE, allowNull: true, field: 'returned_at' },
    make: { type: DataTypes.STRING(200), allowNull: true },
    manufacturer: { type: DataTypes.STRING(200), allowNull: true },
    heatCode: { type: DataTypes.STRING(100), allowNull: true, field: 'heat_code' },
  },
  { sequelize, tableName: 'purchase_inward_lines', paranoid: true }
)

module.exports = PurchaseInwardLine