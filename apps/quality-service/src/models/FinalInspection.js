const { DataTypes, Model } = require('sequelize')
const sequelize = require('../config/database')

class FinalInspection extends Model {}

FinalInspection.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    plantId: { type: DataTypes.UUID, allowNull: false, field: 'plant_id' },
    inspectionNo: { type: DataTypes.STRING, allowNull: false, field: 'inspection_no' },
    date: { type: DataTypes.DATEONLY, allowNull: true, field: 'date' },
    workOrderBatchNumber: { type: DataTypes.STRING, allowNull: false, field: 'work_order_batch_number' },
    workOrderId: { type: DataTypes.UUID, allowNull: true, field: 'work_order_id' },
    partNumber: { type: DataTypes.STRING, allowNull: true, field: 'part_number' },
    qpRef: { type: DataTypes.STRING, allowNull: true, field: 'qp_ref' },
    quantityInspected: { type: DataTypes.DECIMAL, allowNull: false, field: 'quantity_inspected' },
    quantityAccepted: { type: DataTypes.DECIMAL, allowNull: true, field: 'quantity_accepted' },
    quantityRejected: { type: DataTypes.DECIMAL, allowNull: true, field: 'quantity_rejected' },
    rejectionReason: { type: DataTypes.STRING, allowNull: true, field: 'rejection_reason' },
    inspectedBy: { type: DataTypes.STRING, allowNull: true, field: 'inspected_by' },
    customerName: { type: DataTypes.STRING, allowNull: true, field: 'customer_name' },
    orderNumber: { type: DataTypes.STRING, allowNull: true, field: 'order_number' },
    result: { type: DataTypes.STRING, allowNull: false, field: 'result' },
    revision: { type: DataTypes.STRING(50), allowNull: true, field: 'revision' },
    status: { type: DataTypes.STRING, allowNull: false, defaultValue: 'Draft', field: 'status' },
  },
  { sequelize, tableName: 'final_inspections', paranoid: true }
)

module.exports = FinalInspection
