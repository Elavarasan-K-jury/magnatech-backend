const { DataTypes, Model } = require('sequelize')
const sequelize = require('../config/database')
const { encryptFields } = require('@aerospace/shared-utils')

class FAIReport extends Model {}

FAIReport.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    plantId: { type: DataTypes.UUID, allowNull: false, field: 'plant_id' },
    faiNo: { type: DataTypes.STRING, allowNull: false, field: 'fai_no' },
    status: { type: DataTypes.ENUM('draft', 'step1_complete', 'step2_complete', 'step3_complete', 'submitted', 'approved'), allowNull: true, defaultValue: 'draft', field: 'status' },

    /* Step 1 — Form 1: Part Number Accountability */
    productNumber: { type: DataTypes.STRING, allowNull: true, field: 'product_number' },
    productName: { type: DataTypes.STRING(500), allowNull: true, field: 'product_name' },
    batchNumber: { type: DataTypes.STRING(255), allowNull: true, field: 'batch_number' },
    serialNumber: { type: DataTypes.STRING(255), allowNull: true, field: 'serial_number' },
    fairIdentifier: { type: DataTypes.STRING(255), allowNull: true, field: 'fair_identifier' },
    productRevision: { type: DataTypes.STRING(100), allowNull: true, field: 'product_revision' },
    drawingNumber: { type: DataTypes.STRING(255), allowNull: true, field: 'drawing_number' },
    drawingRev: { type: DataTypes.STRING(100), allowNull: true, field: 'drawing_rev' },
    crossRefEco: { type: DataTypes.STRING(255), allowNull: true, field: 'cross_ref_eco' },
    manufacturingOrg: { type: DataTypes.STRING(500), allowNull: true, field: 'manufacturing_org' },
    poNumber: { type: DataTypes.STRING(255), allowNull: true, field: 'po_number' },
    detailAssyFai: { type: DataTypes.ENUM('detail', 'assy'), allowNull: true, field: 'detail_assy_fai' },
    materialType: { type: DataTypes.STRING(255), allowNull: true, field: 'material_type' },
    customerName: { type: DataTypes.STRING(500), allowNull: true, field: 'customer_name' },
    reasonForFai: { type: DataTypes.TEXT, allowNull: true, field: 'reason_for_fai' },
    programProject: { type: DataTypes.TEXT, allowNull: true, field: 'program_project' },

    /* Step 1 Section 3 — Signatures */
    preparedByName: { type: DataTypes.STRING(500), allowNull: true, field: 'prepared_by_name' },
    preparedByDate: { type: DataTypes.DATEONLY, allowNull: true, field: 'prepared_by_date' },
    reviewedByName: { type: DataTypes.STRING(500), allowNull: true, field: 'reviewed_by_name' },
    reviewedByDate: { type: DataTypes.DATEONLY, allowNull: true, field: 'reviewed_by_date' },
    customerApprovedName: { type: DataTypes.STRING(500), allowNull: true, field: 'customer_approved_name' },
    customerApprovedDate: { type: DataTypes.DATEONLY, allowNull: true, field: 'customer_approved_date' },
  },
  { sequelize, tableName: 'fai_reports', paranoid: true, indexes: [{ name: 'fai_reports_plant_fai_no', unique: true, fields: ['plant_id', 'fai_no'] }] }
)

encryptFields(FAIReport, [
  'productName', 'customerName', 'reasonForFai', 'programProject',
  'preparedByName', 'reviewedByName', 'customerApprovedName',
])

module.exports = FAIReport
