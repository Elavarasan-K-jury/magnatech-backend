const { DataTypes, Model } = require('sequelize')
const sequelize = require('../config/database')

class Permission extends Model {}

Permission.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    name: { type: DataTypes.STRING(100), allowNull: false },
    slug: { type: DataTypes.STRING(100), allowNull: false },
    description: { type: DataTypes.TEXT, allowNull: true },
    module: { type: DataTypes.STRING(100), allowNull: false },
    feature: { type: DataTypes.STRING(100), allowNull: true },
    scope: { type: DataTypes.STRING(20), allowNull: false, defaultValue: 'feature' },
    parentId: { type: DataTypes.UUID, allowNull: true },
    isActive: { type: DataTypes.BOOLEAN, defaultValue: true },
  },
  { sequelize, tableName: 'permissions', timestamps: true, paranoid: false, indexes: [{ unique: true, fields: ['slug'] }] }
)

module.exports = Permission
