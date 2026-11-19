const { DataTypes, Model } = require('sequelize')
const sequelize = require('../config/database')

class DimensionLine extends Model {}

DimensionLine.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    plantId: { type: DataTypes.UUID, allowNull: false, field: 'plant_id' },
    dimensionReportId: { type: DataTypes.STRING, allowNull: false, field: 'dimension_report_id' },
    featureName: { type: DataTypes.STRING, allowNull: false, field: 'feature_name' },
    nominalValue: { type: DataTypes.STRING, allowNull: true, field: 'nominal_value' },
    tolerance: { type: DataTypes.STRING, allowNull: true, field: 'tolerance' },
    actualValue: { type: DataTypes.STRING, allowNull: true, field: 'actual_value' },
    instrumentUsed: { type: DataTypes.STRING, allowNull: true, field: 'instrument_used' },
    result: { type: DataTypes.STRING, allowNull: false, field: 'result' },
  },
  { sequelize, tableName: 'dimension_lines', paranoid: true }
)

module.exports = DimensionLine
