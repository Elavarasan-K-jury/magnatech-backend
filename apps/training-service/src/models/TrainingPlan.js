const { DataTypes, Model } = require('sequelize')
const sequelize = require('../config/database')

class TrainingPlan extends Model {}

TrainingPlan.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    plantId: { type: DataTypes.UUID, allowNull: false, field: 'plant_id' },
    planId: { type: DataTypes.STRING(50), allowNull: false, field: 'plan_id' },
    name: { type: DataTypes.STRING(300), allowNull: false, field: 'name' },
    description: { type: DataTypes.TEXT, allowNull: true, field: 'description' },
    categoryId: { type: DataTypes.UUID, allowNull: true, field: 'category_id' },
    targetAudience: { type: DataTypes.STRING(200), allowNull: true, field: 'target_audience' },
    validityDays: { type: DataTypes.INTEGER, allowNull: true, field: 'validity_days' },
    status: { type: DataTypes.ENUM('draft', 'active', 'archived'), allowNull: false, defaultValue: 'draft', field: 'status' },
    createdBy: { type: DataTypes.UUID, allowNull: true, field: 'created_by' },
    updatedBy: { type: DataTypes.UUID, allowNull: true, field: 'updated_by' },
  },
  { sequelize, tableName: 'training_plans', paranoid: true, indexes: [{ name: 'training_plans_plant_plan_id', unique: true, fields: ['plant_id', 'plan_id'] }] }
)

module.exports = TrainingPlan
