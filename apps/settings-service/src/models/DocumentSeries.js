const { DataTypes, Model } = require('sequelize')
const sequelize = require('../config/database')

class DocumentSeries extends Model {}

DocumentSeries.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    moduleKey: { type: DataTypes.STRING(120), allowNull: false, field: 'module_key' },
    moduleName: { type: DataTypes.STRING(200), allowNull: false, field: 'module_name' },
    section: { type: DataTypes.STRING(50), allowNull: false, field: 'section' },
    prefix: { type: DataTypes.STRING(60), allowNull: true, field: 'prefix' },
    number: { type: DataTypes.STRING(30), allowNull: false, field: 'number' },
    suffix: { type: DataTypes.STRING(60), allowNull: true, field: 'suffix' },
  },
  { sequelize, tableName: 'document_series', paranoid: true, indexes: [{ unique: true, fields: ['module_key'] }] }
)

module.exports = DocumentSeries
