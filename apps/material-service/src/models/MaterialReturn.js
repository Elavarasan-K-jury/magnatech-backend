const { DataTypes, Model } = require('sequelize')
const sequelize = require('../config/database')
const { encryptFields } = require('@aerospace/shared-utils')

class MaterialReturn extends Model {}
MaterialReturn.init({
  id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
  plantId: { type: DataTypes.UUID, allowNull: false, field: 'plant_id' },
  returnNo: { type: DataTypes.STRING(100), allowNull: false, field: 'return_no' },
  returnNoteNo: { type: DataTypes.STRING(100), allowNull: true, field: 'return_note_no' },
  returnedNoteId: { type: DataTypes.UUID, allowNull: true, field: 'returned_note_id' },
  verifiedAt: { type: DataTypes.DATE, allowNull: true, field: 'verified_at' },
  date: { type: DataTypes.DATEONLY, allowNull: true, field: 'date' },
  issueNo: { type: DataTypes.STRING(100), allowNull: true, field: 'issue_no' },
  msIssueId: { type: DataTypes.UUID, allowNull: true, field: 'ms_issue_id' },
  mrNumber: { type: DataTypes.STRING(100), allowNull: true, field: 'mr_number' },
  partNumber: { type: DataTypes.STRING(200), allowNull: false, field: 'part_number' },
  unit: { type: DataTypes.STRING(50), allowNull: true },
  description: { type: DataTypes.STRING(500), allowNull: true, field: 'description' },
  quantityIssued: { type: DataTypes.DECIMAL(15, 4), allowNull: true, field: 'quantity_issued' },
  quantityReturned: { type: DataTypes.DECIMAL(15, 4), allowNull: false, field: 'quantity_returned' },
  reason: { type: DataTypes.STRING(500), allowNull: true, field: 'reason' },
  remarks: { type: DataTypes.STRING(500), allowNull: true, field: 'remarks' },
  make: { type: DataTypes.STRING(200), allowNull: true },
  manufacturer: { type: DataTypes.STRING(200), allowNull: true },
}, { sequelize, tableName: 'material_returns', paranoid: true })

encryptFields(MaterialReturn, ['description', 'reason', 'remarks'])

module.exports = MaterialReturn