const { DataTypes, Model } = require('sequelize')
const sequelize = require('../config/database')

class Batch extends Model {}

Batch.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    plantId: { type: DataTypes.UUID, allowNull: false, field: 'plant_id' },
    batchNumber: { type: DataTypes.STRING(100), allowNull: false, field: 'batch_number' },
    materialInwardLineId: { type: DataTypes.UUID, allowNull: true, field: 'material_inward_line_id' },
    parentBatchId: { type: DataTypes.UUID, allowNull: true, field: 'parent_batch_id' },
    description: { type: DataTypes.TEXT, allowNull: true },
    remarks: { type: DataTypes.TEXT, allowNull: true },
    quantity: { type: DataTypes.DECIMAL(15, 4), allowNull: false },
    unit: { type: DataTypes.STRING(20), allowNull: true },
    alloyType: { type: DataTypes.STRING(100), allowNull: true, field: 'alloy_type' },
    heatNumber: { type: DataTypes.STRING(100), allowNull: true, field: 'heat_number' },
    status: { type: DataTypes.STRING(20), defaultValue: 'open', field: 'status' },
  },
  { sequelize, tableName: 'batches', paranoid: true }
)

module.exports = Batch
