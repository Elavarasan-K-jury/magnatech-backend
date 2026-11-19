const { DataTypes, Model } = require('sequelize')
const sequelize = require('../config/database')
const { encryptFields } = require('@aerospace/shared-utils')

class NCR extends Model {}

NCR.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    plantId: { type: DataTypes.UUID, allowNull: false, field: 'plant_id' },
    ncrNo: { type: DataTypes.STRING, allowNull: false, field: 'ncr_no' },
    source: { type: DataTypes.ENUM('Incoming', 'In-process', 'Final', 'Customer'), allowNull: false, field: 'source' },
    linkedRefType: { type: DataTypes.STRING(50), allowNull: true, field: 'linked_ref_type' },
    linkedRefId: { type: DataTypes.UUID, allowNull: true, field: 'linked_ref_id' },
    linkedRefNo: { type: DataTypes.STRING(100), allowNull: true, field: 'linked_ref_no' },
    partNumber: { type: DataTypes.STRING, allowNull: true, field: 'part_number' },
    partName: { type: DataTypes.STRING(200), allowNull: true, field: 'part_name' },
    description: { type: DataTypes.TEXT, allowNull: false, field: 'description' },
    severity: { type: DataTypes.ENUM('Minor', 'Major', 'Critical'), allowNull: false, field: 'severity' },
    status: { type: DataTypes.ENUM('Open', 'Disposition', 'RCA', 'CAPA', 'Verification', 'Closed', 'Cancelled'), allowNull: false, defaultValue: 'Open', field: 'status' },
    reportedBy: { type: DataTypes.STRING, allowNull: true, field: 'reported_by' },
    reportedDate: { type: DataTypes.DATEONLY, allowNull: true, field: 'reported_date' },
    disposition: { type: DataTypes.ENUM('UseAsIs', 'Rework', 'Scrap', 'ReturnToVendor'), allowNull: true, field: 'disposition' },
    dispositionNotes: { type: DataTypes.TEXT, allowNull: true, field: 'disposition_notes' },
    dispositionBy: { type: DataTypes.STRING, allowNull: true, field: 'disposition_by' },
    dispositionDate: { type: DataTypes.DATE, allowNull: true, field: 'disposition_date' },
    rca: { type: DataTypes.TEXT, allowNull: true, field: 'rca' },
    rcaBy: { type: DataTypes.STRING, allowNull: true, field: 'rca_by' },
    rcaDate: { type: DataTypes.DATE, allowNull: true, field: 'rca_date' },
    correctiveAction: { type: DataTypes.TEXT, allowNull: true, field: 'corrective_action' },
    preventiveAction: { type: DataTypes.TEXT, allowNull: true, field: 'preventive_action' },
    capaOwner: { type: DataTypes.STRING, allowNull: true, field: 'capa_owner' },
    capaDueDate: { type: DataTypes.DATEONLY, allowNull: true, field: 'capa_due_date' },
    capaStatus: { type: DataTypes.ENUM('Open', 'InProgress', 'Verified', 'Closed'), allowNull: true, defaultValue: 'Open', field: 'capa_status' },
    effectivenessNotes: { type: DataTypes.TEXT, allowNull: true, field: 'effectiveness_notes' },
    verifiedBy: { type: DataTypes.STRING, allowNull: true, field: 'verified_by' },
    verifiedDate: { type: DataTypes.DATE, allowNull: true, field: 'verified_date' },
    closedBy: { type: DataTypes.STRING, allowNull: true, field: 'closed_by' },
    closedDate: { type: DataTypes.DATE, allowNull: true, field: 'closed_date' },
  },
  { sequelize, tableName: 'ncrs', paranoid: true }
)

// AES-256-GCM encryption for sensitive quality data
encryptFields(NCR, [
  'partName', 'description', 'reportedBy',
  'dispositionNotes', 'dispositionBy',
  'rca', 'rcaBy',
  'correctiveAction', 'preventiveAction', 'capaOwner',
  'effectivenessNotes', 'verifiedBy', 'closedBy',
])

module.exports = NCR
