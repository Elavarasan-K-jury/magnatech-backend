const { DataTypes, Model } = require('sequelize')
const sequelize = require('../config/database')

class MachineType extends Model {}

MachineType.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    name: { type: DataTypes.STRING(100), allowNull: false },
    description: { type: DataTypes.STRING(500), allowNull: true },
    isActive: { type: DataTypes.BOOLEAN, defaultValue: true, field: 'is_active' },
  },
  { sequelize, tableName: 'machine_types', paranoid: true, indexes: [{ unique: true, fields: ['name'] }] }
)

module.exports = MachineType
