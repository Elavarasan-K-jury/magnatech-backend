const { DataTypes, Model } = require('sequelize')
const sequelize = require('../config/database')

class SupplierScope extends Model {}

SupplierScope.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    name: { type: DataTypes.STRING(100), allowNull: false },
    description: { type: DataTypes.STRING(500), allowNull: true },
    isActive: { type: DataTypes.BOOLEAN, defaultValue: true, field: 'is_active' },
    locked: { type: DataTypes.BOOLEAN, defaultValue: false, field: 'is_locked' },
  },
  { sequelize, tableName: 'supplier_scopes', paranoid: true, indexes: [{ unique: true, fields: ['name'] }] }
)

module.exports = SupplierScope