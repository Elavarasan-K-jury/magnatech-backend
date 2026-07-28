const { DataTypes, Model } = require('sequelize')
const sequelize = require('../config/database')

class File extends Model {}

File.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    originalName: { type: DataTypes.STRING(500), allowNull: false, field: 'original_name' },
    key: { type: DataTypes.STRING(500), allowNull: false },
    mimetype: { type: DataTypes.STRING(100), allowNull: false },
    size: { type: DataTypes.BIGINT, allowNull: false },
    provider: { type: DataTypes.STRING(20), allowNull: false },
    uploadedBy: { type: DataTypes.UUID, allowNull: true, field: 'uploaded_by' },
  },
  { sequelize, tableName: 'files' }
)

module.exports = File
