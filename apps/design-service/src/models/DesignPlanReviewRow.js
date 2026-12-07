const { DataTypes, Model } = require('sequelize')
const sequelize = require('../config/database')

class DesignPlanReviewRow extends Model {}

DesignPlanReviewRow.init(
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
    section: { type: DataTypes.STRING(30), allowNull: false },
    slNo: { type: DataTypes.STRING(20), allowNull: true, field: 'sl_no' },
    sortOrder: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0, field: 'sort_order' },
    data: { type: DataTypes.JSONB, allowNull: false, defaultValue: {} },
  },
  {
    sequelize,
    tableName: 'design_plan_review_rows',
    paranoid: false,
    timestamps: true,
    underscored: true,
    indexes: [
      { name: 'design_plan_review_rows_review_section_order', fields: ['review_id', 'section', 'sort_order'] },
      { name: 'design_plan_review_rows_plant', fields: ['plant_id'] },
    ],
  }
)

module.exports = DesignPlanReviewRow
