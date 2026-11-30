const { DataTypes, Model } = require('sequelize')
const sequelize = require('../config/database')

class DesignPlanReview extends Model {}

DesignPlanReview.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    plantId: { type: DataTypes.UUID, allowNull: false, field: 'plant_id' },
    reviewNo: { type: DataTypes.STRING(100), allowNull: false, field: 'review_no' },
    reviewDate: { type: DataTypes.DATEONLY, allowNull: true, field: 'review_date' },
    planReference: { type: DataTypes.STRING(150), allowNull: true, field: 'plan_reference' },
    projectId: { type: DataTypes.UUID, allowNull: true, field: 'project_id' },
    projectName: { type: DataTypes.STRING(200), allowNull: true, field: 'project_name' },
    productId: { type: DataTypes.UUID, allowNull: true, field: 'product_id' },
    productNo: { type: DataTypes.STRING(100), allowNull: true, field: 'product_no' },
    productName: { type: DataTypes.STRING(200), allowNull: true, field: 'product_name' },
    designStage: { type: DataTypes.STRING(100), allowNull: true, field: 'design_stage' },
    plannedActivities: { type: DataTypes.TEXT, allowNull: true, field: 'planned_activities' },
    reviewAgenda: { type: DataTypes.TEXT, allowNull: true, field: 'review_agenda' },
    participants: { type: DataTypes.TEXT, allowNull: true },
    reviewFindings: { type: DataTypes.TEXT, allowNull: true, field: 'review_findings' },
    decisions: { type: DataTypes.TEXT, allowNull: true },
    actionItems: { type: DataTypes.TEXT, allowNull: true, field: 'action_items' },
    nextReviewDate: { type: DataTypes.DATEONLY, allowNull: true, field: 'next_review_date' },
    status: { type: DataTypes.STRING(30), allowNull: false, defaultValue: 'Planned' },
    preparedBy: { type: DataTypes.STRING(200), allowNull: true, field: 'prepared_by' },
    reviewedBy: { type: DataTypes.STRING(200), allowNull: true, field: 'reviewed_by' },
    approvedBy: { type: DataTypes.STRING(200), allowNull: true, field: 'approved_by' },
    remarks: { type: DataTypes.TEXT, allowNull: true },
  },
  {
    sequelize,
    tableName: 'design_plan_reviews',
    paranoid: true,
    indexes: [
      { name: 'design_plan_reviews_plant_review_no', fields: ['plant_id', 'review_no'] },
      { name: 'design_plan_reviews_plant_status', fields: ['plant_id', 'status'] },
    ],
  }
)

module.exports = DesignPlanReview
