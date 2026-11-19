const { DataTypes, Model } = require('sequelize')
const sequelize = require('../config/database')
const { encryptFields } = require('@aerospace/shared-utils')

class CustomerComplaint extends Model {}

CustomerComplaint.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    plantId: { type: DataTypes.UUID, allowNull: false, field: 'plant_id' },
    complaintNumber: { type: DataTypes.STRING, allowNull: false, field: 'complaint_number' },
    customerId: { type: DataTypes.UUID, allowNull: false, field: 'customer_id' },
    customerName: { type: DataTypes.STRING(500), allowNull: true, field: 'customer_name' },
    saleInvoiceId: { type: DataTypes.UUID, allowNull: true, field: 'sale_invoice_id' },
    workOrderId: { type: DataTypes.UUID, allowNull: true, field: 'work_order_id' },
    batchNumber: { type: DataTypes.STRING, allowNull: true, field: 'batch_number' },
    partNumber: { type: DataTypes.STRING, allowNull: false, field: 'part_number' },
    partName: { type: DataTypes.STRING(500), allowNull: true, field: 'part_name' },
    complaintDate: { type: DataTypes.DATEONLY, allowNull: false, field: 'complaint_date' },
    complaintMode: { type: DataTypes.ENUM('email', 'call', 'portal', 'other'), allowNull: false, field: 'complaint_mode' },
    description: { type: DataTypes.TEXT, allowNull: false, field: 'description' },
    severity: { type: DataTypes.ENUM('minor', 'major', 'critical'), allowNull: false, field: 'severity' },
    rmaRequired: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false, field: 'rma_required' },
    rmaNumber: { type: DataTypes.STRING(100), allowNull: true, field: 'rma_number' },
    status: { type: DataTypes.ENUM('open', 'under_investigation', 'ncr_raised', 'resolved', 'closed'), allowNull: false, defaultValue: 'open', field: 'status' },
    approvedRemarks: { type: DataTypes.TEXT, allowNull: true, field: 'approved_remarks' },
    approvedBy: { type: DataTypes.STRING(500), allowNull: true, field: 'approved_by' },
    approvedDate: { type: DataTypes.DATEONLY, allowNull: true, field: 'approved_date' },
    ncrId: { type: DataTypes.UUID, allowNull: true, field: 'ncr_id' },
  },
  { sequelize, tableName: 'customer_complaints', paranoid: true }
)

encryptFields(CustomerComplaint, ['customerName', 'partName', 'description', 'approvedRemarks', 'approvedBy'])

module.exports = CustomerComplaint
