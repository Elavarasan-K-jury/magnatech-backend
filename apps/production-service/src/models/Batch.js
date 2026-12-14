const { DataTypes, Model } = require('sequelize')
const sequelize = require('../config/database')

class Batch extends Model {}

Batch.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    plantId: { type: DataTypes.UUID, allowNull: false, field: 'plant_id' },
    workOrderId: { type: DataTypes.STRING(100), allowNull: true, field: 'work_order_id' },
    productId: { type: DataTypes.STRING(100), allowNull: false, field: 'product_id' },
    productNo: { type: DataTypes.STRING(100), allowNull: true, field: 'product_no' },
    productName: { type: DataTypes.STRING(200), allowNull: true, field: 'product_name' },
    unit: { type: DataTypes.STRING(50), allowNull: true, field: 'unit' },
    batchNumber: { type: DataTypes.STRING(100), allowNull: false, field: 'batch_number' },
    seriesPrefix: { type: DataTypes.STRING(100), allowNull: true, field: 'series_prefix' },
    seriesStart: { type: DataTypes.STRING(50), allowNull: true, field: 'series_start' },
    seriesEnd: { type: DataTypes.STRING(50), allowNull: true, field: 'series_end' },
    challanNumber: { type: DataTypes.STRING(100), allowNull: true, field: 'challan_number' },
    challanQuantity: { type: DataTypes.STRING(50), allowNull: true, field: 'challan_quantity' },
    batchQuantity: { type: DataTypes.STRING(50), allowNull: true, field: 'batch_quantity' },
    heatCode: { type: DataTypes.STRING(100), allowNull: true, field: 'heat_code' },
    committedDate: { type: DataTypes.DATEONLY, allowNull: true, field: 'committed_date' },
    processId: { type: DataTypes.STRING(100), allowNull: true, field: 'process_id' },
    processName: { type: DataTypes.STRING(200), allowNull: true, field: 'process_name' },
    revision: { type: DataTypes.STRING(50), allowNull: true, field: 'revision' },
  },
  { sequelize, tableName: 'production_batches', paranoid: true }
)

module.exports = Batch