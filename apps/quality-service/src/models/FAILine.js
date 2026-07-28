const { DataTypes, Model } = require('sequelize')
const sequelize = require('../config/database')

class FAILine extends Model {}

FAILine.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    faiReportId: { type: DataTypes.STRING, allowNull: false, field: 'fai_report_id' },
    characteristicNo: { type: DataTypes.STRING, allowNull: false, field: 'characteristic_no' },
    characteristicDesc: { type: DataTypes.STRING, allowNull: false, field: 'characteristic_desc' },
    specification: { type: DataTypes.STRING, allowNull: true, field: 'specification' },
    tolerance: { type: DataTypes.STRING, allowNull: true, field: 'tolerance' },
    actualValue: { type: DataTypes.STRING, allowNull: true, field: 'actual_value' },
    instrumentUsed: { type: DataTypes.STRING, allowNull: true, field: 'instrument_used' },
    result: { type: DataTypes.STRING, allowNull: false, field: 'result' },
  },
  { sequelize, tableName: 'fai_lines', paranoid: true }
)

module.exports = FAILine
