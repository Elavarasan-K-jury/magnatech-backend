const { DataTypes, Model } = require('sequelize')
const sequelize = require('../config/database')

class EightDWhyRow extends Model {}

EightDWhyRow.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    plantId: { type: DataTypes.UUID, allowNull: false, field: 'plant_id' },
    reportId: { type: DataTypes.UUID, allowNull: false, field: 'report_id' },
    whyText: { type: DataTypes.TEXT, allowNull: true, field: 'why_text' },
    rootCause: { type: DataTypes.TEXT, allowNull: true, field: 'root_cause' },
  },
  { sequelize, tableName: 'eight_d_why_rows', paranoid: true }
)

module.exports = EightDWhyRow
