const { DataTypes, Model } = require('sequelize')
const sequelize = require('../config/database')

class FAILine extends Model {}

FAILine.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    plantId: { type: DataTypes.UUID, allowNull: false, field: 'plant_id' },
    faiReportId: { type: DataTypes.UUID, allowNull: false, field: 'fai_report_id' },
    charNo: { type: DataTypes.STRING(100), allowNull: true, field: 'char_no' },
    serialNumber: { type: DataTypes.STRING(255), allowNull: true, field: 'serial_number' },
    referenceLocation: { type: DataTypes.STRING(500), allowNull: true, field: 'reference_location' },
    characteristicDesignator: { type: DataTypes.STRING(255), allowNull: true, field: 'characteristic_designator' },
    engineeringRequirement: { type: DataTypes.TEXT, allowNull: true, field: 'engineering_requirement' },
    upperTol: { type: DataTypes.STRING(100), allowNull: true, field: 'upper_tol' },
    lowerTol: { type: DataTypes.STRING(100), allowNull: true, field: 'lower_tol' },
    actualData: { type: DataTypes.TEXT, allowNull: true, field: 'actual_data' },
    result: { type: DataTypes.STRING(100), allowNull: true, field: 'result' },
    inspectionMethod: { type: DataTypes.STRING(500), allowNull: true, field: 'inspection_method' },
  },
  { sequelize, tableName: 'fai_lines', paranoid: true }
)

module.exports = FAILine
