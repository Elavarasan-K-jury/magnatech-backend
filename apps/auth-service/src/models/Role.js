const { DataTypes, Model } = require('sequelize')
const sequelize = require('../config/database')

class Role extends Model {}

Role.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    name: { type: DataTypes.STRING(100), allowNull: false },
    slug: { type: DataTypes.STRING(100), allowNull: false },
    description: { type: DataTypes.TEXT, allowNull: true },
    departmentId: { type: DataTypes.UUID, allowNull: false, field: 'department_id' },
    isActive: { type: DataTypes.BOOLEAN, defaultValue: true },
  },
  { sequelize, tableName: 'roles', paranoid: true, indexes: [{ unique: true, fields: ['slug'] }] }
)

module.exports = Role
