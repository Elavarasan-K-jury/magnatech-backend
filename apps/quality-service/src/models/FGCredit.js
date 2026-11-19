const { DataTypes, Model } = require('sequelize')
const sequelize = require('../config/database')

class FGCredit extends Model {}

FGCredit.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    plantId: { type: DataTypes.UUID, allowNull: false, field: 'plant_id' },
    fgCreditNo: { type: DataTypes.STRING(100), allowNull: false, field: 'fg_credit_no' },
    date: { type: DataTypes.DATEONLY, allowNull: true, field: 'date' },
    finalInspectionId: { type: DataTypes.UUID, allowNull: true, field: 'final_inspection_id' },
    inspectionNo: { type: DataTypes.STRING(100), allowNull: true, field: 'inspection_no' },
    workOrderBatchNumber: { type: DataTypes.STRING(100), allowNull: true, field: 'work_order_batch_number' },
    workOrderId: { type: DataTypes.UUID, allowNull: true, field: 'work_order_id' },
    partNumber: { type: DataTypes.STRING(100), allowNull: true, field: 'part_number' },
    partNumberName: { type: DataTypes.STRING(200), allowNull: true, field: 'part_number_name' },
    revision: { type: DataTypes.STRING(50), allowNull: true, field: 'revision' },
    customerName: { type: DataTypes.STRING(200), allowNull: true, field: 'customer_name' },
    orderNumber: { type: DataTypes.STRING(100), allowNull: true, field: 'order_number' },
    quantityInspected: { type: DataTypes.INTEGER, allowNull: true, field: 'quantity_inspected' },
    quantityAccepted: { type: DataTypes.INTEGER, allowNull: true, field: 'quantity_accepted' },
    quantityRejected: { type: DataTypes.INTEGER, allowNull: true, field: 'quantity_rejected' },
    quantityCredited: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0, field: 'quantity_credited' },
    unit: { type: DataTypes.STRING(50), allowNull: true, field: 'unit' },
    result: { type: DataTypes.STRING(20), allowNull: true, field: 'result' },
    inspectedBy: { type: DataTypes.STRING(200), allowNull: true, field: 'inspected_by' },
    status: { type: DataTypes.STRING(20), allowNull: false, defaultValue: 'Credited', field: 'status' },
    invoiceId: { type: DataTypes.UUID, allowNull: true, field: 'invoice_id' },
    remarks: { type: DataTypes.TEXT, allowNull: true, field: 'remarks' },
  },
  { sequelize, tableName: 'fg_credits', paranoid: true }
)

module.exports = FGCredit
