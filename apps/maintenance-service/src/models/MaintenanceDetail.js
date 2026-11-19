const { DataTypes, Model } = require('sequelize')
const sequelize = require('../config/database')
const { encryptFields } = require('@aerospace/shared-utils')

class MaintenanceDetail extends Model {}

MaintenanceDetail.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    plantId: { type: DataTypes.UUID, allowNull: false, field: 'plant_id' },
    maintenanceNo: { type: DataTypes.STRING, allowNull: false, field: 'maintenance_no' },
    date: { type: DataTypes.DATEONLY, allowNull: true },
    machineId: { type: DataTypes.STRING, allowNull: false, field: 'machine_id' },
    machineName: { type: DataTypes.STRING, allowNull: false, field: 'machine_name' },
    relatedPmId: { type: DataTypes.STRING, allowNull: true, field: 'related_pm_id' },
    plannedMaintenanceId: { type: DataTypes.UUID, allowNull: true, field: 'planned_maintenance_id' },
    maintenanceType: { type: DataTypes.STRING, allowNull: false, field: 'maintenance_type' },
    checklist: { type: DataTypes.JSON, allowNull: true, field: 'checklist' },
    completedAt: { type: DataTypes.DATE, allowNull: true, field: 'completed_at' },
    problemDescription: { type: DataTypes.STRING(500), allowNull: false, field: 'problem_description' },
    actionTaken: { type: DataTypes.STRING(500), allowNull: true, field: 'action_taken' },
    sparesUsed: { type: DataTypes.STRING(500), allowNull: true, field: 'spares_used' },
    downtimeStart: { type: DataTypes.DATE, allowNull: true, field: 'downtime_start' },
    downtimeEnd: { type: DataTypes.DATE, allowNull: true, field: 'downtime_end' },
    downtimeDuration: { type: DataTypes.STRING, allowNull: true, field: 'downtime_duration' },
    technicianName: { type: DataTypes.STRING(500), allowNull: false, field: 'technician_name' },
    status: { type: DataTypes.STRING, allowNull: false },
  },
  { sequelize, tableName: 'maintenance_details', paranoid: true }
)

// AES-256-GCM encryption for PII and operational data
encryptFields(MaintenanceDetail, [
  'problemDescription', 'actionTaken', 'sparesUsed', 'technicianName',
])

module.exports = MaintenanceDetail
