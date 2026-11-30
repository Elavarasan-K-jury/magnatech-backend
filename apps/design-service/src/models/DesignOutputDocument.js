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
    revision: { type: DataTypes.STRING(50), allowNull: true },
    issueDate: { type: DataTypes.DATEONLY, allowNull: true, field: 'issue_date' },
    status: { type: DataTypes.STRING(30), allowNull: false, defaultValue: 'Draft' },
    preparedBy: { type: DataTypes.STRING(200), allowNull: true, field: 'prepared_by' },
    checkedBy: { type: DataTypes.STRING(200), allowNull: true, field: 'checked_by' },
    approvedBy: { type: DataTypes.STRING(200), allowNull: true, field: 'approved_by' },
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
