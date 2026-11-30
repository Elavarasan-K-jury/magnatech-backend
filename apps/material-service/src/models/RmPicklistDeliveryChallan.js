const { DataTypes, Model } = require('sequelize')
const sequelize = require('../config/database')

class RmPicklistDeliveryChallan extends Model {}

RmPicklistDeliveryChallan.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    plantId: { type: DataTypes.UUID, allowNull: false, field: 'plant_id' },
    outsourcingOrderId: { type: DataTypes.UUID, allowNull: false, field: 'outsourcing_order_id' },
    issueNo: { type: DataTypes.STRING(100), allowNull: false, field: 'issue_no' },
    challanNo: { type: DataTypes.STRING(100), allowNull: true, field: 'challan_no' },
    challanDate: { type: DataTypes.DATEONLY, allowNull: true, field: 'challan_date' },
    natureOfJobWork: { type: DataTypes.STRING(500), allowNull: true, field: 'nature_of_job_work' },
    modeOfTransport: { type: DataTypes.STRING(100), allowNull: true, field: 'mode_of_transport' },
    issueAt: { type: DataTypes.DATE, allowNull: true, field: 'issue_at' },
    expectedDuration: { type: DataTypes.STRING(100), allowNull: true, field: 'expected_duration' },
  },
  {
    sequelize,
    tableName: 'rm_picklist_delivery_challans',
    paranoid: true,
    indexes: [
      { name: 'rm_picklist_dc_plant_issue_unique', unique: true, fields: ['plant_id', 'issue_no'] },
      { name: 'rm_picklist_dc_order', fields: ['outsourcing_order_id'] },
    ],
  }
)

module.exports = RmPicklistDeliveryChallan
