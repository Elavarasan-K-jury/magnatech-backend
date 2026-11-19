const { DataTypes, Model } = require('sequelize')
const sequelize = require('../config/database')

class EightDSimilarProcess extends Model {}

EightDSimilarProcess.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    plantId: { type: DataTypes.UUID, allowNull: false, field: 'plant_id' },
    reportId: { type: DataTypes.UUID, allowNull: false, field: 'report_id' },
    productId: { type: DataTypes.UUID, allowNull: true, field: 'product_id' },
    productNumber: { type: DataTypes.STRING, allowNull: true, field: 'product_number' },
    productName: { type: DataTypes.STRING(500), allowNull: true, field: 'product_name' },
    processName: { type: DataTypes.TEXT, allowNull: true, field: 'process_name' },
  },
  { sequelize, tableName: 'eight_d_similar_processes', paranoid: true }
)

module.exports = EightDSimilarProcess
