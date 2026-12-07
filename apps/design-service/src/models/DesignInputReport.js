const { DataTypes, Model } = require('sequelize')
const sequelize = require('../config/database')

class DesignInputReport extends Model {}

DesignInputReport.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    plantId: { type: DataTypes.UUID, allowNull: false, field: 'plant_id' },
    reportNo: { type: DataTypes.STRING(100), allowNull: false, field: 'report_no' },
    reportDate: { type: DataTypes.DATEONLY, allowNull: true, field: 'report_date' },
    projectId: { type: DataTypes.UUID, allowNull: true, field: 'project_id' },
    projectName: { type: DataTypes.STRING(200), allowNull: true, field: 'project_name' },
    productId: { type: DataTypes.UUID, allowNull: true, field: 'product_id' },
    productNo: { type: DataTypes.STRING(100), allowNull: true, field: 'product_no' },
    productName: { type: DataTypes.STRING(200), allowNull: true, field: 'product_name' },
    customerId: { type: DataTypes.STRING(100), allowNull: true, field: 'customer_id' },
    customerName: { type: DataTypes.STRING(500), allowNull: true, field: 'customer_name' },
    customerPn: { type: DataTypes.STRING(150), allowNull: true, field: 'customer_pn' },
    mtPn: { type: DataTypes.STRING(150), allowNull: true, field: 'mt_pn' },
    revision: { type: DataTypes.STRING(50), allowNull: true },
    revisionDate: { type: DataTypes.DATEONLY, allowNull: true, field: 'revision_date' },
    standard: { type: DataTypes.STRING(100), allowNull: true, defaultValue: 'AS9100 Rev D' },
    logoUrl: { type: DataTypes.TEXT, allowNull: true, field: 'logo_url' },
    summary: { type: DataTypes.TEXT, allowNull: true },
    designStage: { type: DataTypes.STRING(100), allowNull: true, field: 'design_stage' },
    inputSource: { type: DataTypes.STRING(100), allowNull: true, field: 'input_source' },
    requirementTitle: { type: DataTypes.STRING(200), allowNull: true, field: 'requirement_title' },
    requirementDetails: { type: DataTypes.TEXT, allowNull: true, field: 'requirement_details' },
    acceptanceCriteria: { type: DataTypes.TEXT, allowNull: true, field: 'acceptance_criteria' },
    status: { type: DataTypes.STRING(30), allowNull: false, defaultValue: 'Draft' },
    submittedBy: { type: DataTypes.STRING(200), allowNull: true, field: 'submitted_by' },
    submittedByUserId: { type: DataTypes.UUID, allowNull: true, field: 'submitted_by_user_id' },
    submittedAt: { type: DataTypes.DATE, allowNull: true, field: 'submitted_at' },
    preparedBy: { type: DataTypes.STRING(200), allowNull: true, field: 'prepared_by' },
    preparedByUserId: { type: DataTypes.UUID, allowNull: true, field: 'prepared_by_user_id' },
    preparedByDesignation: { type: DataTypes.STRING(150), allowNull: true, field: 'prepared_by_designation' },
    reviewedBy: { type: DataTypes.STRING(200), allowNull: true, field: 'reviewed_by' },
    reviewedByUserId: { type: DataTypes.UUID, allowNull: true, field: 'reviewed_by_user_id' },
    reviewedByDesignation: { type: DataTypes.STRING(150), allowNull: true, field: 'reviewed_by_designation' },
    reviewedByRole: { type: DataTypes.STRING(150), allowNull: true, field: 'reviewed_by_role' },
    reviewedAt: { type: DataTypes.DATE, allowNull: true, field: 'reviewed_at' },
    reviewComments: { type: DataTypes.TEXT, allowNull: true, field: 'review_comments' },
    approvedBy: { type: DataTypes.STRING(200), allowNull: true, field: 'approved_by' },
    approvedByUserId: { type: DataTypes.UUID, allowNull: true, field: 'approved_by_user_id' },
    approvedByDesignation: { type: DataTypes.STRING(150), allowNull: true, field: 'approved_by_designation' },
    approvedByRole: { type: DataTypes.STRING(150), allowNull: true, field: 'approved_by_role' },
    approvedAt: { type: DataTypes.DATE, allowNull: true, field: 'approved_at' },
    approvalComments: { type: DataTypes.TEXT, allowNull: true, field: 'approval_comments' },
    reviewDate: { type: DataTypes.DATEONLY, allowNull: true, field: 'review_date' },
    approvedDate: { type: DataTypes.DATEONLY, allowNull: true, field: 'approved_date' },
    reopenedBy: { type: DataTypes.STRING(200), allowNull: true, field: 'reopened_by' },
    reopenedByUserId: { type: DataTypes.UUID, allowNull: true, field: 'reopened_by_user_id' },
    reopenedAt: { type: DataTypes.DATE, allowNull: true, field: 'reopened_at' },
    reopenComments: { type: DataTypes.TEXT, allowNull: true, field: 'reopen_comments' },
    remarks: { type: DataTypes.TEXT, allowNull: true },
  },
  {
    sequelize,
    tableName: 'design_input_reports',
    paranoid: true,
    indexes: [
      { name: 'design_input_reports_plant_report_no', fields: ['plant_id', 'report_no'] },
      { name: 'design_input_reports_plant_status', fields: ['plant_id', 'status'] },
    ],
  }
)

module.exports = DesignInputReport
