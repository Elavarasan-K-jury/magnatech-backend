const { DataTypes, Model } = require('sequelize')
const sequelize = require('../config/database')
const { encryptFields } = require('@aerospace/shared-utils')

class PlannedMaintenance extends Model {}

PlannedMaintenance.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    plantId: { type: DataTypes.UUID, allowNull: false, field: 'plant_id' },
    pmId: { type: DataTypes.STRING, allowNull: false, field: 'pm_id' },
    machineId: { type: DataTypes.STRING, allowNull: false, field: 'machine_id' },
    machineName: { type: DataTypes.STRING, allowNull: false, field: 'machine_name' },
    maintenanceType: { type: DataTypes.STRING, allowNull: true, field: 'maintenance_type' },
    frequency: { type: DataTypes.STRING, allowNull: false },
    frequencyValue: { type: DataTypes.INTEGER, allowNull: true, field: 'frequency_value' },
    checkpoints: { type: DataTypes.JSON, allowNull: true, field: 'checkpoints' },
    lastDoneDate: { type: DataTypes.DATEONLY, allowNull: true, field: 'last_done_date' },
    nextDueDate: { type: DataTypes.DATEONLY, allowNull: true, field: 'next_due_date' },
    responsiblePerson: { type: DataTypes.STRING(500), allowNull: true, field: 'responsible_person' },
    status: { type: DataTypes.STRING, allowNull: false },
  },
  { sequelize, tableName: 'planned_maintenances', paranoid: true }
)

encryptFields(PlannedMaintenance, ['responsiblePerson'])

module.exports = PlannedMaintenance
