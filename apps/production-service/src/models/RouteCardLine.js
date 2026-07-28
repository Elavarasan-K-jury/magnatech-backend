const { DataTypes, Model } = require('sequelize')
const sequelize = require('../config/database')

class RouteCardLine extends Model {}

RouteCardLine.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    routeCardId: { type: DataTypes.UUID, allowNull: false, field: 'route_card_id' },
    sequenceNo: { type: DataTypes.INTEGER, allowNull: false, field: 'sequence_no' },
    operationDetail: { type: DataTypes.STRING(255), allowNull: true, field: 'operation_detail' },
    machineAssigned: { type: DataTypes.STRING(200), allowNull: true, field: 'machine_assigned' },
    setupTime: { type: DataTypes.STRING(50), allowNull: true, field: 'setup_time' },
    machineTime: { type: DataTypes.STRING(50), allowNull: true, field: 'machine_time' },
    status: { type: DataTypes.STRING(50), defaultValue: 'Pending', field: 'status' },
  },
  { sequelize, tableName: 'route_card_lines', paranoid: true }
)

module.exports = RouteCardLine
