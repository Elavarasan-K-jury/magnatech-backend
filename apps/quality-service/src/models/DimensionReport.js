const { DataTypes, Model } = require('sequelize')
const sequelize = require('../config/database')

class DimensionReport extends Model {}

DimensionReport.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    plantId: { type: DataTypes.UUID, allowNull: false, field: 'plant_id' },
    reportNo: { type: DataTypes.STRING, allowNull: false, field: 'report_no' },
    date: { type: DataTypes.DATEONLY, allowNull: true, field: 'date' },
    partNumber: { type: DataTypes.STRING, allowNull: false, field: 'part_number' },
    linkedInspectionType: { type: DataTypes.STRING, allowNull: false, field: 'linked_inspection_type' },
    linkedInspectionNo: { type: DataTypes.STRING, allowNull: true, field: 'linked_inspection_no' },
    measuredBy: { type: DataTypes.STRING, allowNull: true, field: 'measured_by' },
    overallResult: { type: DataTypes.STRING, allowNull: false, field: 'overall_result' },
    remarks: { type: DataTypes.STRING, allowNull: true, field: 'remarks' },
  },
  { sequelize, tableName: 'dimension_reports', paranoid: true }
)

module.exports = DimensionReport
