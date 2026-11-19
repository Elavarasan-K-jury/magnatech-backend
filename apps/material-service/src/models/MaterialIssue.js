const { DataTypes, Model } = require('sequelize')
const sequelize = require('../config/database')
const { encryptFields } = require('@aerospace/shared-utils')

class MaterialIssue extends Model {}
MaterialIssue.init({
  id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
  plantId: { type: DataTypes.UUID, allowNull: false, field: 'plant_id' },
  issueNo: { type: DataTypes.STRING(100), allowNull: false, field: 'issue_no' },
  date: { type: DataTypes.DATEONLY, allowNull: true, field: 'date' },
  partNumber: { type: DataTypes.STRING(200), allowNull: false, field: 'part_number' },
  description: { type: DataTypes.STRING(500), allowNull: true, field: 'description' },
  quantityIssued: { type: DataTypes.DECIMAL(15, 4), allowNull: false, field: 'quantity_issued' },
  quantityReturned: { type: DataTypes.DECIMAL(15, 4), allowNull: true, field: 'quantity_returned' },
  issuedTo: { type: DataTypes.STRING(500), allowNull: true, field: 'issued_to' },
  mrNumber: { type: DataTypes.STRING(100), allowNull: true, field: 'mr_number' },
  mrRequirementId: { type: DataTypes.UUID, allowNull: true, field: 'mr_requirement_id' },
  remarks: { type: DataTypes.STRING(500), allowNull: true, field: 'remarks' },
  make: { type: DataTypes.STRING(200), allowNull: true },
  manufacturer: { type: DataTypes.STRING(200), allowNull: true },
  heatCode: { type: DataTypes.STRING(100), allowNull: true, field: 'heat_code' },
}, { sequelize, tableName: 'material_issues', paranoid: true })

encryptFields(MaterialIssue, ['description', 'issuedTo', 'remarks'])

module.exports = MaterialIssue
