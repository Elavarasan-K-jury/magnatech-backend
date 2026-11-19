const { DataTypes, Model } = require('sequelize')
const sequelize = require('../config/database')

class EightDCorrectiveAction extends Model {}

EightDCorrectiveAction.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    plantId: { type: DataTypes.UUID, allowNull: false, field: 'plant_id' },
    reportId: { type: DataTypes.UUID, allowNull: false, field: 'report_id' },
    responsible: { type: DataTypes.STRING(500), allowNull: true, field: 'responsible' },
    action: { type: DataTypes.TEXT, allowNull: true, field: 'action' },
    targetDate: { type: DataTypes.DATEONLY, allowNull: true, field: 'target_date' },
    remarks: { type: DataTypes.TEXT, allowNull: true, field: 'remarks' },
  },
  { sequelize, tableName: 'eight_d_corrective_actions', paranoid: true }
)

module.exports = EightDCorrectiveAction
