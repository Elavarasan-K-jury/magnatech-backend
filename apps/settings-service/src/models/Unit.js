const { DataTypes, Model } = require('sequelize')
const sequelize = require('../config/database')

class Unit extends Model {}

Unit.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    code: { type: DataTypes.STRING(30), allowNull: false },
    name: { type: DataTypes.STRING(100), allowNull: false },
    symbol: { type: DataTypes.STRING(30), allowNull: true },
    category: { type: DataTypes.STRING(50), allowNull: false, defaultValue: 'Other' },
    sortOrder: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0, field: 'sort_order' },
    isActive: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true, field: 'is_active' },
    isSystem: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false, field: 'is_system' },
  },
  {
    sequelize,
    tableName: 'units',
    paranoid: true,
    indexes: [
      { fields: ['category'] },
      { fields: ['is_active'] },
    ],
  }
)

module.exports = Unit
