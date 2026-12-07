const { DataTypes, Model } = require('sequelize')
const sequelize = require('../config/database')

class DesignOutputDocument extends Model {}

DesignOutputDocument.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    plantId: { type: DataTypes.UUID, allowNull: false, field: 'plant_id' },
    documentNo: { type: DataTypes.STRING(100), allowNull: false, field: 'document_no' },
    documentTitle: { type: DataTypes.STRING(250), allowNull: false, field: 'document_title' },
    documentType: { type: DataTypes.STRING(100), allowNull: true, field: 'document_type' },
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
    issueDate: { type: DataTypes.DATEONLY, allowNull: true, field: 'issue_date' },
    standard: { type: DataTypes.STRING(100), allowNull: true, defaultValue: 'AS9100 Rev D' },
    logoUrl: { type: DataTypes.TEXT, allowNull: true, field: 'logo_url' },
    summary: { type: DataTypes.TEXT, allowNull: true },
    status: { type: DataTypes.STRING(30), allowNull: false, defaultValue: 'Draft' },
    submittedBy: { type: DataTypes.STRING(200), allowNull: true, field: 'submitted_by' },
    submittedByUserId: { type: DataTypes.UUID, allowNull: true, field: 'submitted_by_user_id' },
    submittedAt: { type: DataTypes.DATE, allowNull: true, field: 'submitted_at' },
    preparedBy: { type: DataTypes.STRING(200), allowNull: true, field: 'prepared_by' },
    preparedByUserId: { type: DataTypes.UUID, allowNull: true, field: 'prepared_by_user_id' },
    preparedByDesignation: { type: DataTypes.STRING(150), allowNull: true, field: 'prepared_by_designation' },
    checkedBy: { type: DataTypes.STRING(200), allowNull: true, field: 'checked_by' },
    reviewedBy: { type: DataTypes.STRING(200), allowNull: true, field: 'reviewed_by' },
    reviewedByUserId: { type: DataTypes.UUID, allowNull: true, field: 'reviewed_by_user_id' },
    reviewedByDesignation: { type: DataTypes.STRING(150), allowNull: true, field: 'reviewed_by_designation' },
    reviewedByRole: { type: DataTypes.STRING(150), allowNull: true, field: 'reviewed_by_role' },
    reviewedAt: { type: DataTypes.DATE, allowNull: true, field: 'reviewed_at' },
    reviewComments: { type: DataTypes.TEXT, allowNull: true, field: 'review_comments' },
    reviewDate: { type: DataTypes.DATEONLY, allowNull: true, field: 'review_date' },
    approvedBy: { type: DataTypes.STRING(200), allowNull: true, field: 'approved_by' },
    approvedByUserId: { type: DataTypes.UUID, allowNull: true, field: 'approved_by_user_id' },
    approvedByDesignation: { type: DataTypes.STRING(150), allowNull: true, field: 'approved_by_designation' },
    approvedByRole: { type: DataTypes.STRING(150), allowNull: true, field: 'approved_by_role' },
    approvedAt: { type: DataTypes.DATE, allowNull: true, field: 'approved_at' },
    approvalComments: { type: DataTypes.TEXT, allowNull: true, field: 'approval_comments' },
    approvedDate: { type: DataTypes.DATEONLY, allowNull: true, field: 'approved_date' },
    reopenedBy: { type: DataTypes.STRING(200), allowNull: true, field: 'reopened_by' },
    reopenedByUserId: { type: DataTypes.UUID, allowNull: true, field: 'reopened_by_user_id' },
    reopenedAt: { type: DataTypes.DATE, allowNull: true, field: 'reopened_at' },
    reopenComments: { type: DataTypes.TEXT, allowNull: true, field: 'reopen_comments' },
    fileUrl: { type: DataTypes.TEXT, allowNull: true, field: 'file_url' },
    fileName: { type: DataTypes.STRING(255), allowNull: true, field: 'file_name' },
    description: { type: DataTypes.TEXT, allowNull: true },
    remarks: { type: DataTypes.TEXT, allowNull: true },
  },
  {
    sequelize,
    tableName: 'design_output_documents',
    paranoid: true,
    indexes: [
      { name: 'design_output_documents_plant_document_no', fields: ['plant_id', 'document_no'] },
      { name: 'design_output_documents_plant_status', fields: ['plant_id', 'status'] },
    ],
  }
)

module.exports = DesignOutputDocument
