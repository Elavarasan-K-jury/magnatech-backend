const { DataTypes, Model } = require('sequelize')
const sequelize = require('../config/database')
const { encryptFields } = require('@aerospace/shared-utils')

class CAPARecord extends Model {}

CAPARecord.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    plantId: { type: DataTypes.UUID, allowNull: false, field: 'plant_id' },
    ncrId: { type: DataTypes.UUID, allowNull: false, field: 'ncr_id' },
    correctiveAction: { type: DataTypes.TEXT, allowNull: true, field: 'corrective_action' },
    preventiveAction: { type: DataTypes.TEXT, allowNull: true, field: 'preventive_action' },
    owner: { type: DataTypes.STRING(500), allowNull: true, field: 'owner' },
    dueDate: { type: DataTypes.DATEONLY, allowNull: true, field: 'due_date' },
    status: { type: DataTypes.ENUM('open', 'in_progress', 'verified', 'closed'), allowNull: false, defaultValue: 'open', field: 'status' },
    effectivenessVerifiedBy: { type: DataTypes.STRING(500), allowNull: true, field: 'effectiveness_verified_by' },
    effectivenessVerifiedDate: { type: DataTypes.DATE, allowNull: true, field: 'effectiveness_verified_date' },
    effectivenessRemarks: { type: DataTypes.TEXT, allowNull: true, field: 'effectiveness_remarks' },
  },
  { sequelize, tableName: 'capa_records', paranoid: true }
)

encryptFields(CAPARecord, [
  'correctiveAction', 'preventiveAction', 'owner',
  'effectivenessVerifiedBy', 'effectivenessRemarks',
])

module.exports = CAPARecord
