const { DataTypes, Model } = require('sequelize')
const sequelize = require('../config/database')

class NameConfiguration extends Model {}

NameConfiguration.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    section: { type: DataTypes.STRING(50), allowNull: false, field: 'section' },
    key: { type: DataTypes.STRING(100), allowNull: false, field: 'key' },
    defaultName: { type: DataTypes.STRING(200), allowNull: false, field: 'default_name' },
    displayName: { type: DataTypes.STRING(200), allowNull: false, field: 'display_name' },
  },
  { sequelize, tableName: 'name_configurations', paranoid: true, indexes: [{ unique: true, fields: ['key'] }] }
)

module.exports = NameConfiguration
