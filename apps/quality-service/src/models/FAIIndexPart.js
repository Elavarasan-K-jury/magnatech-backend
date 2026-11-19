const { DataTypes, Model } = require('sequelize')
const sequelize = require('../config/database')

class FAIIndexPart extends Model {}

FAIIndexPart.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    plantId: { type: DataTypes.UUID, allowNull: false, field: 'plant_id' },
    faiReportId: { type: DataTypes.UUID, allowNull: false, field: 'fai_report_id' },
    indexNo: { type: DataTypes.INTEGER, allowNull: true, field: 'index_no' },
    partNumber: { type: DataTypes.STRING, allowNull: true, field: 'part_number' },
    partName: { type: DataTypes.STRING(500), allowNull: true, field: 'part_name' },
    serialNumber: { type: DataTypes.STRING(255), allowNull: true, field: 'serial_number' },
    fairIdentifier: { type: DataTypes.STRING(255), allowNull: true, field: 'fair_identifier' },
    comments: { type: DataTypes.TEXT, allowNull: true, field: 'comments' },
  },
  { sequelize, tableName: 'fai_index_parts', paranoid: true }
)

module.exports = FAIIndexPart
