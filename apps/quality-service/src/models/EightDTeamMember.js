const { DataTypes, Model } = require('sequelize')
const sequelize = require('../config/database')

class EightDTeamMember extends Model {}

EightDTeamMember.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    plantId: { type: DataTypes.UUID, allowNull: false, field: 'plant_id' },
    reportId: { type: DataTypes.UUID, allowNull: false, field: 'report_id' },
    employeeId: { type: DataTypes.UUID, allowNull: true, field: 'employee_id' },
    employeeName: { type: DataTypes.STRING(500), allowNull: true, field: 'employee_name' },
    role: { type: DataTypes.STRING(255), allowNull: true, field: 'role' },
    department: { type: DataTypes.STRING(255), allowNull: true, field: 'department' },
  },
  { sequelize, tableName: 'eight_d_team_members', paranoid: true }
)

module.exports = EightDTeamMember
