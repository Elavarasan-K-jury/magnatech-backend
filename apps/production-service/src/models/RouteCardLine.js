const { DataTypes, Model } = require('sequelize')
const sequelize = require('../config/database')
const { encryptFields } = require('@aerospace/shared-utils')

class RouteCardLine extends Model {}

RouteCardLine.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    plantId: { type: DataTypes.UUID, allowNull: false, field: 'plant_id' },
    routeCardId: { type: DataTypes.UUID, allowNull: false, field: 'route_card_id' },
    sequenceNo: { type: DataTypes.INTEGER, allowNull: false, field: 'sequence_no' },
    operationDetail: { type: DataTypes.STRING(500), allowNull: true, field: 'operation_detail' },
    description: { type: DataTypes.TEXT, allowNull: true, field: 'description' },
    fixtureUsed: { type: DataTypes.STRING(500), allowNull: true, field: 'fixture_used' },
    fixtureIds: { type: DataTypes.JSON, allowNull: true, field: 'fixture_ids' },
    toolList: { type: DataTypes.TEXT, allowNull: true, field: 'tool_list' },
    machineAssigned: { type: DataTypes.STRING(200), allowNull: true, field: 'machine_assigned' },
    alternateMachines: { type: DataTypes.JSON, allowNull: true, field: 'alternate_machines' },
    toolIds: { type: DataTypes.JSON, allowNull: true, field: 'tool_ids' },
    setupTime: { type: DataTypes.STRING(50), allowNull: true, field: 'setup_time' },
    machineTime: { type: DataTypes.STRING(50), allowNull: true, field: 'machine_time' },
    ncProgram: { type: DataTypes.TEXT, allowNull: true, field: 'nc_program' },
    operationImages: { type: DataTypes.JSON, allowNull: true, field: 'operation_images' },
    acceptedQty: { type: DataTypes.DECIMAL(15, 4), allowNull: true, field: 'accepted_qty' },
    rejectedQty: { type: DataTypes.DECIMAL(15, 4), allowNull: true, field: 'rejected_qty' },
    rejectionRemarks: { type: DataTypes.TEXT, allowNull: true, field: 'rejection_remarks' },
    nonConformingQty: { type: DataTypes.DECIMAL(15, 4), allowNull: true, field: 'non_conforming_qty' },
    nonConformingRemarks: { type: DataTypes.TEXT, allowNull: true, field: 'non_conforming_remarks' },
    status: { type: DataTypes.STRING(50), defaultValue: 'Pending', field: 'status' },
    isFinalInspection: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false, field: 'is_final_inspection' },
  },
  { sequelize, tableName: 'route_card_lines', paranoid: true }
)

// AES-256-GCM encryption for manufacturing IP fields
encryptFields(RouteCardLine, [
  'operationDetail', 'description', 'ncProgram',
  'fixtureUsed', 'toolList',
  'rejectionRemarks', 'nonConformingRemarks',
])

module.exports = RouteCardLine
