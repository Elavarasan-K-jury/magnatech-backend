const { DataTypes, Model } = require('sequelize')
const sequelize = require('../config/database')
const { encryptFields } = require('@aerospace/shared-utils')

class MachineSchedule extends Model {}

MachineSchedule.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    plantId: { type: DataTypes.UUID, allowNull: false, field: 'plant_id' },
    scheduleId: { type: DataTypes.STRING(100), allowNull: false, field: 'schedule_id' },
    machineName: { type: DataTypes.STRING(200), allowNull: false, field: 'machine_name' },
    workOrderBatchNumber: { type: DataTypes.STRING(100), allowNull: true, field: 'work_order_batch_number' },
    operationDetail: { type: DataTypes.STRING(500), allowNull: true, field: 'operation_detail' },
    assignedUserId: { type: DataTypes.UUID, allowNull: true, field: 'assigned_user_id' },
    assignedUserName: { type: DataTypes.STRING(500), allowNull: true, field: 'assigned_user_name' },
    scheduledDate: { type: DataTypes.DATEONLY, allowNull: true, field: 'scheduled_date' },
    shift: { type: DataTypes.STRING(50), allowNull: true, field: 'shift' },
    setupTime: { type: DataTypes.STRING(50), allowNull: true, field: 'setup_time' },
    machineTime: { type: DataTypes.STRING(50), allowNull: true, field: 'machine_time' },
    quantity: { type: DataTypes.INTEGER, allowNull: true, field: 'quantity' },
    status: { type: DataTypes.STRING(50), defaultValue: 'Scheduled', field: 'status' },
  },
  { sequelize, tableName: 'machine_schedules', paranoid: true }
)

encryptFields(MachineSchedule, ['operationDetail', 'assignedUserName'])

module.exports = MachineSchedule
