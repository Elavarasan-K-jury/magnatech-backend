const { DataTypes, Model } = require('sequelize')
const sequelize = require('../config/database')

class InspectionReading extends Model {}

InspectionReading.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    plantId: { type: DataTypes.UUID, allowNull: false, field: 'plant_id' },
    inspectionNo: { type: DataTypes.STRING, allowNull: false, field: 'inspection_no' },
    inspectionType: { type: DataTypes.STRING, allowNull: false, field: 'inspection_type' },
    qualityPlanId: { type: DataTypes.UUID, allowNull: false, field: 'quality_plan_id' },
    qualityPlanLineId: { type: DataTypes.UUID, allowNull: false, field: 'quality_plan_line_id' },
    serialNumber: { type: DataTypes.STRING, allowNull: false, field: 'serial_number' },
    actualValue: { type: DataTypes.STRING, allowNull: false, field: 'actual_value' },
    remarks: { type: DataTypes.TEXT, allowNull: true, field: 'remarks' },
    result: { type: DataTypes.STRING, allowNull: false, field: 'result' },
  },
  { sequelize, tableName: 'inspection_readings', paranoid: true }
)

module.exports = InspectionReading
