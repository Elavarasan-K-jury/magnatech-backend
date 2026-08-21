const { DataTypes, Model } = require('sequelize')
const sequelize = require('../config/database')

class CalibrationHistory extends Model {}

CalibrationHistory.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    instrumentId: { type: DataTypes.STRING, allowNull: false, field: 'instrument_id' },
    calibrationDate: { type: DataTypes.DATEONLY, allowNull: false, field: 'calibration_date' },
    certNo: { type: DataTypes.STRING, allowNull: true, field: 'cert_no' },
    remarks: { type: DataTypes.STRING, allowNull: true, field: 'remarks' },
    certificateUrl: { type: DataTypes.STRING, allowNull: true, field: 'certificate_url' },
    certificateFileName: { type: DataTypes.STRING, allowNull: true, field: 'certificate_file_name' },
    enteredBy: { type: DataTypes.STRING, allowNull: true, field: 'entered_by' },
    nextDueDate: { type: DataTypes.DATEONLY, allowNull: true, field: 'next_due_date' },
  },
  { sequelize, tableName: 'calibration_history', paranoid: true }
)

module.exports = CalibrationHistory