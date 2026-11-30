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
    customerName: { type: DataTypes.STRING(500), allowNull: true, field: 'customer_name' },
    designStage: { type: DataTypes.STRING(100), allowNull: true, field: 'design_stage' },
    inputSource: { type: DataTypes.STRING(100), allowNull: true, field: 'input_source' },
    requirementTitle: { type: DataTypes.STRING(200), allowNull: true, field: 'requirement_title' },
    requirementDetails: { type: DataTypes.TEXT, allowNull: true, field: 'requirement_details' },
    acceptanceCriteria: { type: DataTypes.TEXT, allowNull: true, field: 'acceptance_criteria' },
    status: { type: DataTypes.STRING(30), allowNull: false, defaultValue: 'Draft' },
    preparedBy: { type: DataTypes.STRING(200), allowNull: true, field: 'prepared_by' },
    reviewedBy: { type: DataTypes.STRING(200), allowNull: true, field: 'reviewed_by' },
    approvedBy: { type: DataTypes.STRING(200), allowNull: true, field: 'approved_by' },
    reviewDate: { type: DataTypes.DATEONLY, allowNull: true, field: 'review_date' },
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
