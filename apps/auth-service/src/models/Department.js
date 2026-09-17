const { DataTypes, Model } = require('sequelize')
const sequelize = require('../config/database')

class Department extends Model {}

Department.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    name: { type: DataTypes.STRING(100), allowNull: false },
    slug: { type: DataTypes.STRING(100), allowNull: false },
    description: { type: DataTypes.TEXT, allowNull: true },
    isActive: { type: DataTypes.BOOLEAN, defaultValue: true },
  },
  { sequelize, tableName: 'departments', paranoid: true, indexes: [{ unique: true, fields: ['name'] }, { unique: true, fields: ['slug'] }] }
)

module.exports = Department
