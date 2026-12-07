const { DataTypes, Model } = require('sequelize')
const sequelize = require('../config/database')

class DesignPlanReviewAction extends Model {}

DesignPlanReviewAction.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    plantId: { type: DataTypes.UUID, allowNull: false, field: 'plant_id' },
    reviewId: {
      type: DataTypes.UUID,
      allowNull: false,
      field: 'review_id',
      references: { model: 'design_plan_reviews', key: 'id' },
      onDelete: 'CASCADE',
    },
    action: { type: DataTypes.STRING(30), allowNull: false },
    fromStatus: { type: DataTypes.STRING(30), allowNull: true, field: 'from_status' },
    toStatus: { type: DataTypes.STRING(30), allowNull: true, field: 'to_status' },
    userId: { type: DataTypes.UUID, allowNull: true, field: 'user_id' },
    userName: { type: DataTypes.STRING(200), allowNull: true, field: 'user_name' },
    userRole: { type: DataTypes.STRING(150), allowNull: true, field: 'user_role' },
    comments: { type: DataTypes.TEXT, allowNull: true },
  },
  {
    sequelize,
    tableName: 'design_plan_review_actions',
    paranoid: false,
    timestamps: true,
    underscored: true,
    indexes: [
      { name: 'design_plan_review_actions_review_created', fields: ['review_id', 'created_at'] },
      { name: 'design_plan_review_actions_plant', fields: ['plant_id'] },
    ],
  }
)

module.exports = DesignPlanReviewAction
