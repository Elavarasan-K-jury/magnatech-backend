const { DataTypes, Model } = require('sequelize')
const sequelize = require('../config/database')
const { encryptFields } = require('@aerospace/shared-utils')

class EngineeringChangeNote extends Model {}

EngineeringChangeNote.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    plantId: { type: DataTypes.UUID, allowNull: false, field: 'plant_id' },
    ecnNo: { type: DataTypes.STRING(100), allowNull: false, field: 'ecn_no' },
    date: { type: DataTypes.DATEONLY, allowNull: true, field: 'date' },
    productId: { type: DataTypes.STRING(100), allowNull: false, field: 'product_id' },
    productNo: { type: DataTypes.STRING(100), allowNull: true, field: 'product_no' },
    name: { type: DataTypes.STRING(500), allowNull: true, field: 'name' },
    revision: { type: DataTypes.STRING(50), allowNull: true, field: 'revision' },
    ecnDetails: { type: DataTypes.TEXT, allowNull: true, field: 'ecn_details' },
    partNumber: { type: DataTypes.STRING(100), allowNull: true, field: 'part_number' },
    approvalStatus: { type: DataTypes.STRING(50), defaultValue: 'Pending', field: 'approval_status' },
    approvedBy: { type: DataTypes.STRING(500), allowNull: true, field: 'approved_by' },
    approvedAt: { type: DataTypes.DATE, allowNull: true, field: 'approved_at' },
  },
  { sequelize, tableName: 'engineering_change_notes', paranoid: true }
)

encryptFields(EngineeringChangeNote, ['name', 'ecnDetails', 'approvedBy'])

module.exports = EngineeringChangeNote
