const { DataTypes, Model } = require('sequelize')
const sequelize = require('../config/database')

class ProcessMachineMapping extends Model {}

ProcessMachineMapping.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    plantId: { type: DataTypes.UUID, allowNull: false, field: 'plant_id' },
    productId: { type: DataTypes.STRING(100), allowNull: false, field: 'product_id' },
    productNumber: { type: DataTypes.STRING(100), allowNull: true, field: 'product_number' },
    operationDetail: { type: DataTypes.TEXT, allowNull: false, field: 'operation_detail' },
    processDetailId: { type: DataTypes.STRING(100), allowNull: true, field: 'process_detail_id' },
    machineName: { type: DataTypes.STRING(200), allowNull: false, field: 'machine_name' },
    machineId: { type: DataTypes.STRING(100), allowNull: true, field: 'machine_id' },
    alternativeMachines: { type: DataTypes.JSON, allowNull: true, field: 'alternative_machines' },
    revision: { type: DataTypes.STRING(50), allowNull: true, field: 'revision' },
  },
  { sequelize, tableName: 'process_machine_mappings', paranoid: true }
)

module.exports = ProcessMachineMapping
