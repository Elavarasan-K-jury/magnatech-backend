const { DataTypes, Model } = require('sequelize')
const sequelize = require('../config/database')

class Competency extends Model {}

Competency.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    name: { type: DataTypes.STRING(200), allowNull: false, field: 'name' },
    description: { type: DataTypes.TEXT, allowNull: true, field: 'description' },
    category: { type: DataTypes.STRING(100), allowNull: true, field: 'category' },
    roleId: { type: DataTypes.UUID, allowNull: true, field: 'role_id' },
    eligibility: { type: DataTypes.TEXT, allowNull: true, field: 'eligibility' },
    basicSkill: { type: DataTypes.TEXT, allowNull: true, field: 'basic_skill' },
    sortOrder: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0, field: 'sort_order' },
    isActive: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true, field: 'is_active' },
  },
  { sequelize, tableName: 'competencies', paranoid: true, indexes: [{ unique: true, fields: ['name'] }] }
)

module.exports = Competency
