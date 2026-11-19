const { DataTypes, Model } = require('sequelize')
const sequelize = require('../config/database')

class EightDIcaAction extends Model {}

EightDIcaAction.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    plantId: { type: DataTypes.UUID, allowNull: false, field: 'plant_id' },
    reportId: { type: DataTypes.UUID, allowNull: false, field: 'report_id' },
    actionText: { type: DataTypes.TEXT, allowNull: true, field: 'action_text' },
  },
  { sequelize, tableName: 'eight_d_ica_actions', paranoid: true }
)

module.exports = EightDIcaAction
