const { DataTypes, Model } = require('sequelize')
const sequelize = require('../config/database')

class ProcessDetail extends Model {}

ProcessDetail.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    productId: { type: DataTypes.STRING(100), allowNull: false, field: 'product_id' },
    productNumber: { type: DataTypes.STRING(100), allowNull: true, field: 'product_number' },
    operationDetail: { type: DataTypes.TEXT, allowNull: false, field: 'operation_detail' },
    revision: { type: DataTypes.STRING(50), allowNull: true, field: 'revision' },
    programNumber: { type: DataTypes.STRING(100), allowNull: true, field: 'program_number' },
    setupTime: { type: DataTypes.STRING(50), allowNull: true, field: 'setup_time' },
    machineTime: { type: DataTypes.STRING(50), allowNull: true, field: 'machine_time' },
  },
  { sequelize, tableName: 'process_details', paranoid: true }
)

module.exports = ProcessDetail
