const { DataTypes, Model } = require('sequelize')
const sequelize = require('../config/database')

class RouteCard extends Model {}

RouteCard.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    plantId: { type: DataTypes.UUID, allowNull: false, field: 'plant_id' },
    routeCardNo: { type: DataTypes.STRING(100), allowNull: false, field: 'route_card_no' },
    workOrderId: { type: DataTypes.STRING(100), allowNull: false, field: 'work_order_id' },
    batchId: { type: DataTypes.UUID, allowNull: true, field: 'batch_id' },
    productId: { type: DataTypes.STRING(100), allowNull: true, field: 'product_id' },
    workOrderBatchNumber: { type: DataTypes.STRING(100), allowNull: true, field: 'work_order_batch_number' },
    partNumberName: { type: DataTypes.STRING(200), allowNull: true, field: 'part_number_name' },
    unit: { type: DataTypes.STRING(50), allowNull: true, field: 'unit' },
    revision: { type: DataTypes.STRING(50), allowNull: true, field: 'revision' },
    dateCreated: { type: DataTypes.DATEONLY, allowNull: true, field: 'date_created' },
    totalOperations: { type: DataTypes.INTEGER, defaultValue: 0, field: 'total_operations' },
    status: { type: DataTypes.STRING(50), defaultValue: 'Pending', field: 'status' },
  },
  { sequelize, tableName: 'route_cards', paranoid: true }
)

module.exports = RouteCard
