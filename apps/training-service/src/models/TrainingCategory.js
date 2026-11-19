const { DataTypes, Model } = require('sequelize')
const sequelize = require('../config/database')

class TrainingCategory extends Model {}

TrainingCategory.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    plantId: { type: DataTypes.UUID, allowNull: false, field: 'plant_id' },
    name: { type: DataTypes.STRING(200), allowNull: false, field: 'name' },
    description: { type: DataTypes.TEXT, allowNull: true, field: 'description' },
    color: { type: DataTypes.STRING(7), allowNull: true, field: 'color', defaultValue: '#3B82F6' },
    sortOrder: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0, field: 'sort_order' },
    isActive: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true, field: 'is_active' },
  },
  { sequelize, tableName: 'training_categories', paranoid: true }
)

module.exports = TrainingCategory
