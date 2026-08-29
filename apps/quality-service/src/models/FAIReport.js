const { DataTypes, Model } = require('sequelize')
const sequelize = require('../config/database')
const { encryptFields } = require('@aerospace/shared-utils')

class FAIReport extends Model {}

FAIReport.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    faiNo: { type: DataTypes.STRING, allowNull: false, field: 'fai_no' },
    date: { type: DataTypes.DATEONLY, allowNull: true, field: 'date' },
    partNumber: { type: DataTypes.STRING, allowNull: false, field: 'part_number' },
    revision: { type: DataTypes.STRING, allowNull: true, field: 'revision' },
    workOrderBatchNumber: { type: DataTypes.STRING, allowNull: true, field: 'work_order_batch_number' },
    preparedBy: { type: DataTypes.STRING, allowNull: true, field: 'prepared_by' },
    overallStatus: { type: DataTypes.STRING, allowNull: false, field: 'overall_status' },
    remarks: { type: DataTypes.STRING, allowNull: true, field: 'remarks' },
  },
  { sequelize, tableName: 'fai_reports', paranoid: true }
)

encryptFields(FAIReport, ['preparedBy', 'remarks'])

module.exports = FAIReport
