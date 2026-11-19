const { DataTypes, Model } = require('sequelize')
const sequelize = require('../config/database')

class MachineDetail extends Model {}

MachineDetail.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    plantId: { type: DataTypes.UUID, allowNull: false, field: 'plant_id' },
    machineId: { type: DataTypes.STRING, allowNull: false, field: 'machine_id' },
    machineName: { type: DataTypes.STRING, allowNull: false, field: 'machine_name' },
    machineType: { type: DataTypes.STRING, allowNull: false, field: 'machine_type' },
    makeModel: { type: DataTypes.STRING, allowNull: true, field: 'make_model' },
    location: { type: DataTypes.STRING, allowNull: true },
    status: { type: DataTypes.STRING, allowNull: false },
    installationDate: { type: DataTypes.DATEONLY, allowNull: true, field: 'installation_date' },
    lastMaintenanceDate: { type: DataTypes.DATEONLY, allowNull: true, field: 'last_maintenance_date' },
    maintenanceTypes: { type: DataTypes.JSON, allowNull: false, defaultValue: [], field: 'maintenance_types' },
    specification: { type: DataTypes.STRING(500), allowNull: true },
    remarks: { type: DataTypes.STRING, allowNull: true },
  },
  { sequelize, tableName: 'machine_details', paranoid: true }
)

module.exports = MachineDetail
