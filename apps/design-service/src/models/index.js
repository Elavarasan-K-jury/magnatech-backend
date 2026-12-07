const sequelize = require('../config/database')
const { registerPlantScopeHooks } = require('@aerospace/shared-utils')
const DesignInputReport = require('./DesignInputReport')
const DesignInputReportRow = require('./DesignInputReportRow')
const DesignInputReportAction = require('./DesignInputReportAction')
const DesignPlanReview = require('./DesignPlanReview')
const DesignPlanReviewRow = require('./DesignPlanReviewRow')
const DesignPlanReviewAction = require('./DesignPlanReviewAction')
const DesignOutputDocument = require('./DesignOutputDocument')
const DesignOutputDocumentRow = require('./DesignOutputDocumentRow')
const DesignOutputDocumentAction = require('./DesignOutputDocumentAction')

registerPlantScopeHooks(sequelize)

DesignInputReport.hasMany(DesignInputReportRow, {
  foreignKey: 'reportId',
  as: 'rows',
  onDelete: 'CASCADE',
})
DesignInputReportRow.belongsTo(DesignInputReport, {
  foreignKey: 'reportId',
  as: 'report',
})

DesignInputReport.hasMany(DesignInputReportAction, {
  foreignKey: 'reportId',
  as: 'actions',
  onDelete: 'CASCADE',
})
DesignInputReportAction.belongsTo(DesignInputReport, {
  foreignKey: 'reportId',
  as: 'report',
})

DesignPlanReview.hasMany(DesignPlanReviewRow, {
  foreignKey: 'reviewId',
  as: 'rows',
  onDelete: 'CASCADE',
})
DesignPlanReviewRow.belongsTo(DesignPlanReview, {
  foreignKey: 'reviewId',
  as: 'review',
})

DesignPlanReview.hasMany(DesignPlanReviewAction, {
  foreignKey: 'reviewId',
  as: 'actions',
  onDelete: 'CASCADE',
})
DesignPlanReviewAction.belongsTo(DesignPlanReview, {
  foreignKey: 'reviewId',
  as: 'review',
})

DesignOutputDocument.hasMany(DesignOutputDocumentRow, {
  foreignKey: 'documentId',
  as: 'rows',
  onDelete: 'CASCADE',
})
DesignOutputDocumentRow.belongsTo(DesignOutputDocument, {
  foreignKey: 'documentId',
  as: 'document',
})

DesignOutputDocument.hasMany(DesignOutputDocumentAction, {
  foreignKey: 'documentId',
  as: 'actions',
  onDelete: 'CASCADE',
})
DesignOutputDocumentAction.belongsTo(DesignOutputDocument, {
  foreignKey: 'documentId',
  as: 'document',
})

module.exports = {
  DesignInputReport, DesignInputReportRow, DesignInputReportAction, DesignPlanReview, DesignPlanReviewRow, DesignPlanReviewAction,
  DesignOutputDocument, DesignOutputDocumentRow, DesignOutputDocumentAction, sequelize,
}
module.exports.default = sequelize
