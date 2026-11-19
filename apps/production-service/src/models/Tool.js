const { DataTypes, Model } = require('sequelize')
const sequelize = require('../config/database')

class Tool extends Model {}

Tool.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    plantId: { type: DataTypes.UUID, allowNull: false, field: 'plant_id' },
    partNumber: { type: DataTypes.STRING(100), allowNull: false, field: 'tool_part_number' },
    description: { type: DataTypes.TEXT, allowNull: true, field: 'description' },
    preferredHolder: { type: DataTypes.STRING(200), allowNull: true, field: 'preferred_holder' },
    operation: { type: DataTypes.STRING(200), allowNull: true, field: 'operation' },
    overhang: { type: DataTypes.STRING(50), allowNull: true, field: 'overhang' },
    cuttingMinutes: { type: DataTypes.STRING(50), allowNull: true, field: 'cutting_minutes' },
    toolLife: { type: DataTypes.STRING(50), allowNull: true, field: 'tool_life' },
    images: { type: DataTypes.JSON, allowNull: true, field: 'images' },
  },
  { sequelize, tableName: 'tools', paranoid: true }
)

module.exports = Tool
