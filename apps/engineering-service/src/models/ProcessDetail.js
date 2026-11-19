const { DataTypes, Model } = require('sequelize')
const sequelize = require('../config/database')
const { encryptFields } = require('@aerospace/shared-utils')

class ProcessDetail extends Model {}

ProcessDetail.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    plantId: { type: DataTypes.UUID, allowNull: false, field: 'plant_id' },
    productId: { type: DataTypes.STRING(100), allowNull: false, field: 'product_id' },
    productNumber: { type: DataTypes.STRING(100), allowNull: true, field: 'product_number' },
    sequenceNo: { type: DataTypes.INTEGER, allowNull: true, field: 'sequence_no' },
    operationDetail: { type: DataTypes.TEXT, allowNull: false, field: 'operation_detail' },
    description: { type: DataTypes.TEXT, allowNull: true, field: 'description' },
    revision: { type: DataTypes.STRING(50), allowNull: true, field: 'revision' },
    ncProgram: { type: DataTypes.TEXT, allowNull: true, field: 'nc_program' },
    ncProgramRevision: { type: DataTypes.STRING(50), allowNull: true, field: 'nc_program_revision' },
    fixtureUsed: { type: DataTypes.STRING(500), allowNull: true, field: 'fixture_used' },
    fixtureIds: { type: DataTypes.JSON, allowNull: true, field: 'fixture_ids' },
    toolList: { type: DataTypes.TEXT, allowNull: true, field: 'tool_list' },
    machine: { type: DataTypes.STRING(200), allowNull: true, field: 'machine' },
    alternateMachines: { type: DataTypes.JSON, allowNull: true, field: 'alternate_machines' },
    toolIds: { type: DataTypes.JSON, allowNull: true, field: 'tool_ids' },
    notes: { type: DataTypes.TEXT, allowNull: true, field: 'notes' },
    operationImages: { type: DataTypes.JSON, allowNull: true, field: 'operation_images' },
    programNumber: { type: DataTypes.STRING(100), allowNull: true, field: 'program_number' },
    setupTime: { type: DataTypes.STRING(50), allowNull: true, field: 'setup_time' },
    machineTime: { type: DataTypes.STRING(50), allowNull: true, field: 'machine_time' },
    isFinalInspection: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false, field: 'is_final_inspection' },
  },
  { sequelize, tableName: 'process_details', paranoid: true }
)

// AES-256-GCM encryption for manufacturing IP fields
encryptFields(ProcessDetail, [
  'operationDetail', 'description', 'ncProgram',
  'fixtureUsed', 'toolList', 'notes',
])

module.exports = ProcessDetail
