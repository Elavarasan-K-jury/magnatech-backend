const { DataTypes, Model } = require('sequelize')
const sequelize = require('../config/database')

class StorageConfig extends Model {}

StorageConfig.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    provider: { type: DataTypes.STRING(20), allowNull: false },
    config: { type: DataTypes.JSONB, allowNull: false, defaultValue: {} },
    isActive: { type: DataTypes.BOOLEAN, defaultValue: true },
    createdBy: { type: DataTypes.UUID, allowNull: true, field: 'created_by' },
  },
  { sequelize, tableName: 'storage_configs' }
)

module.exports = StorageConfig
