const { DataTypes, Model } = require('sequelize')
const sequelize = require('../config/database')

class SkillMatrixField extends Model {}

SkillMatrixField.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    name: { type: DataTypes.STRING(200), allowNull: false, field: 'name' },
    fieldType: { type: DataTypes.STRING(20), allowNull: false, defaultValue: 'text', field: 'field_type' },
    sortOrder: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0, field: 'sort_order' },
    isActive: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true, field: 'is_active' },
  },
  { sequelize, tableName: 'skill_matrix_fields', paranoid: true, indexes: [{ unique: true, fields: ['name'] }] }
)

module.exports = SkillMatrixField
