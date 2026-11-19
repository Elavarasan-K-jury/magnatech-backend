const { DataTypes, Model } = require('sequelize')
const sequelize = require('../config/database')
const { encryptFields } = require('@aerospace/shared-utils')

class NonConformanceReport extends Model {}

NonConformanceReport.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    plantId: { type: DataTypes.UUID, allowNull: false, field: 'plant_id' },
    ncNumber: { type: DataTypes.STRING, allowNull: false, field: 'nc_number' },
    source: { type: DataTypes.ENUM('incoming_inspection', 'inprocess_inspection', 'final_inspection', 'customer_complaint'), allowNull: false, field: 'source' },
    sourceReferenceId: { type: DataTypes.UUID, allowNull: true, field: 'source_reference_id' },
    sourceReferenceNo: { type: DataTypes.STRING(100), allowNull: true, field: 'source_reference_no' },
    partNumber: { type: DataTypes.STRING, allowNull: true, field: 'part_number' },
    partName: { type: DataTypes.STRING(500), allowNull: true, field: 'part_name' },
    batchNumber: { type: DataTypes.STRING(100), allowNull: true, field: 'batch_number' },
    workOrderId: { type: DataTypes.UUID, allowNull: true, field: 'work_order_id' },
    description: { type: DataTypes.TEXT, allowNull: false, field: 'description' },
    severity: { type: DataTypes.ENUM('minor', 'major', 'critical'), allowNull: false, field: 'severity' },
    disposition: { type: DataTypes.ENUM('pending', 'use_as_is', 'rework', 'scrap', 'return_to_vendor'), allowNull: true, defaultValue: 'pending', field: 'disposition' },
    dispositionApprovedBy: { type: DataTypes.STRING(500), allowNull: true, field: 'disposition_approved_by' },
    dispositionDate: { type: DataTypes.DATE, allowNull: true, field: 'disposition_date' },
    dispositionRemarks: { type: DataTypes.TEXT, allowNull: true, field: 'disposition_remarks' },
    rootCause: { type: DataTypes.TEXT, allowNull: true, field: 'root_cause' },
    rootCausePdf: { type: DataTypes.STRING(500), allowNull: true, field: 'root_cause_pdf' },
    rootCausePdfName: { type: DataTypes.STRING(255), allowNull: true, field: 'root_cause_pdf_name' },
    status: { type: DataTypes.ENUM('open', 'disposition_pending', 'capa_pending', 'closed'), allowNull: false, defaultValue: 'open', field: 'status' },
    raisedBy: { type: DataTypes.STRING(500), allowNull: true, field: 'raised_by' },
    raisedDate: { type: DataTypes.DATEONLY, allowNull: true, field: 'raised_date' },
  },
  { sequelize, tableName: 'non_conformance_reports', paranoid: true }
)

encryptFields(NonConformanceReport, [
  'partName', 'description', 'dispositionApprovedBy',
  'dispositionRemarks', 'rootCause', 'raisedBy',
])

module.exports = NonConformanceReport
