const { DataTypes, Model } = require('sequelize')
const sequelize = require('../config/database')
const { encryptFields } = require('@aerospace/shared-utils')

class EngineeringChangeAction extends Model {}

EngineeringChangeAction.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    plantId: { type: DataTypes.UUID, allowNull: false, field: 'plant_id' },
    ecnId: { type: DataTypes.STRING(100), allowNull: false, field: 'ecn_id' },
    action: { type: DataTypes.TEXT, allowNull: false, field: 'action' },
    employeeId: { type: DataTypes.STRING(100), allowNull: false, field: 'employee_id' },
    employeeName: { type: DataTypes.STRING(500), allowNull: true, field: 'employee_name' },
    employeeDepartment: { type: DataTypes.STRING(500), allowNull: true, field: 'employee_department' },
    employeeRole: { type: DataTypes.STRING(500), allowNull: true, field: 'employee_role' },
    targetDate: { type: DataTypes.DATEONLY, allowNull: true, field: 'target_date' },
    sequenceNo: { type: DataTypes.INTEGER, defaultValue: 0, field: 'sequence_no' },
    status: { type: DataTypes.STRING(50), defaultValue: 'Pending', field: 'status' },
    completedAt: { type: DataTypes.DATE, allowNull: true, field: 'completed_at' },
    completedBy: { type: DataTypes.STRING(500), allowNull: true, field: 'completed_by' },
  },
  { sequelize, tableName: 'engineering_change_actions', paranoid: true }
)

encryptFields(EngineeringChangeAction, [
  'action', 'employeeName', 'employeeDepartment', 'employeeRole',
])

module.exports = EngineeringChangeAction