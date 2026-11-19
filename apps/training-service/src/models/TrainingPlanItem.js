const { DataTypes, Model } = require('sequelize')
const sequelize = require('../config/database')

class TrainingPlanItem extends Model {}

TrainingPlanItem.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    plantId: { type: DataTypes.UUID, allowNull: false, field: 'plant_id' },
    planId: { type: DataTypes.UUID, allowNull: false, field: 'plan_id' },
    trainingItemId: { type: DataTypes.UUID, allowNull: false, field: 'training_item_id' },
    sortOrder: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0, field: 'sort_order' },
    isRequired: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true, field: 'is_required' },
  },
  { sequelize, tableName: 'training_plan_items', paranoid: true }
)

module.exports = TrainingPlanItem
