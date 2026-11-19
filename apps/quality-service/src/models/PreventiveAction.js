const { DataTypes, Model } = require('sequelize')
const sequelize = require('../config/database')
const { encryptFields } = require('@aerospace/shared-utils')

class PreventiveAction extends Model {}

PreventiveAction.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    plantId: { type: DataTypes.UUID, allowNull: false, field: 'plant_id' },
    ncrId: { type: DataTypes.UUID, allowNull: true, field: 'ncr_id' },
    complaintId: { type: DataTypes.UUID, allowNull: true, field: 'complaint_id' },
    teamMember: { type: DataTypes.STRING(500), allowNull: true, field: 'team_member' },
    whatToChange: { type: DataTypes.TEXT, allowNull: true, field: 'what_to_change' },
    targetDate: { type: DataTypes.DATEONLY, allowNull: true, field: 'target_date' },
    remarks: { type: DataTypes.TEXT, allowNull: true, field: 'remarks' },
    status: { type: DataTypes.ENUM('pending', 'done'), allowNull: false, defaultValue: 'pending', field: 'status' },
    doneDate: { type: DataTypes.DATEONLY, allowNull: true, field: 'done_date' },
  },
  { sequelize, tableName: 'preventive_actions', paranoid: true }
)

encryptFields(PreventiveAction, ['teamMember', 'whatToChange', 'remarks'])

module.exports = PreventiveAction
