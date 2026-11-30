const { DataTypes, Model } = require('sequelize')
const sequelize = require('../config/database')

class IncomingInspection extends Model {}

IncomingInspection.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    plantId: { type: DataTypes.UUID, allowNull: false, field: 'plant_id' },
    inspectionNo: { type: DataTypes.STRING, allowNull: false, field: 'inspection_no' },
    date: { type: DataTypes.DATEONLY, allowNull: true, field: 'date' },
    supplierName: { type: DataTypes.STRING, allowNull: false, field: 'supplier_name' },
    orderNumber: { type: DataTypes.STRING, allowNull: true, field: 'order_number' },
    partNumber: { type: DataTypes.STRING, allowNull: false, field: 'part_number' },
    qpRef: { type: DataTypes.STRING, allowNull: true, field: 'qp_ref' },
    unit: { type: DataTypes.STRING(50), allowNull: true },
    sourceType: { type: DataTypes.STRING(20), allowNull: false, defaultValue: 'purchase', field: 'source_type' },
    purchaseInwardId: { type: DataTypes.UUID, allowNull: true, field: 'purchase_inward_id' },
    purchaseInwardLineId: { type: DataTypes.UUID, allowNull: true, field: 'purchase_inward_line_id' },
    outsourcingInwardId: { type: DataTypes.UUID, allowNull: true, field: 'outsourcing_inward_id' },
    outsourcingInwardLineId: { type: DataTypes.UUID, allowNull: true, field: 'outsourcing_inward_line_id' },
    quantityInspected: { type: DataTypes.DECIMAL, allowNull: false, field: 'quantity_inspected' },
    quantityAccepted: { type: DataTypes.DECIMAL, allowNull: true, field: 'quantity_accepted' },
    quantityRejected: { type: DataTypes.DECIMAL, allowNull: true, field: 'quantity_rejected' },
    rejectionReason: { type: DataTypes.STRING, allowNull: true, field: 'rejection_reason' },
    inspectedBy: { type: DataTypes.STRING, allowNull: true, field: 'inspected_by' },
    result: { type: DataTypes.STRING, allowNull: false, field: 'result' },
  },
  { sequelize, tableName: 'incoming_inspections', paranoid: true }
)

module.exports = IncomingInspection
