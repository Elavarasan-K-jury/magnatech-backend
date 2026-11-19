const { DataTypes, Model } = require('sequelize')
const sequelize = require('../config/database')

class SkillMatrix extends Model {}

SkillMatrix.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    plantId: { type: DataTypes.UUID, allowNull: false, field: 'plant_id' },
    employeeId: { type: DataTypes.UUID, allowNull: false, field: 'employee_id' },
    employeeCode: { type: DataTypes.STRING(100), allowNull: true, field: 'employee_code' },
    employeeName: { type: DataTypes.STRING(200), allowNull: false, field: 'employee_name' },
    department: { type: DataTypes.STRING(200), allowNull: true, field: 'department' },
    level: { type: DataTypes.STRING(100), allowNull: true, field: 'level' },
    role: { type: DataTypes.STRING(100), allowNull: true, field: 'role' },
    data: { type: DataTypes.JSONB, allowNull: false, defaultValue: {}, field: 'data' },
    remarks: { type: DataTypes.TEXT, allowNull: true, field: 'remarks' },
  },
  { sequelize, tableName: 'skill_matrices', paranoid: true }
)

module.exports = SkillMatrix
