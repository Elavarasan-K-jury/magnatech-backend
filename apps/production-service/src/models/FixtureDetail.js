const { DataTypes, Model } = require('sequelize')
const sequelize = require('../config/database')

class FixtureDetail extends Model {}

FixtureDetail.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    plantId: { type: DataTypes.UUID, allowNull: false, field: 'plant_id' },
    fixtureId: { type: DataTypes.STRING(100), allowNull: false, field: 'fixture_id' },
    fixtureName: { type: DataTypes.STRING(200), allowNull: false, field: 'fixture_name' },
    linkedPartNumber: { type: DataTypes.STRING(200), allowNull: true, field: 'linked_part_number' },
    linkedMachine: { type: DataTypes.STRING(200), allowNull: true, field: 'linked_machine' },
    condition: { type: DataTypes.STRING(100), defaultValue: 'Good', field: 'condition' },
    location: { type: DataTypes.STRING(255), allowNull: true, field: 'location' },
    lastMaintenanceDate: { type: DataTypes.DATEONLY, allowNull: true, field: 'last_maintenance_date' },
    remarks: { type: DataTypes.TEXT, allowNull: true, field: 'remarks' },
  },
  { sequelize, tableName: 'fixture_details', paranoid: true }
)

module.exports = FixtureDetail
