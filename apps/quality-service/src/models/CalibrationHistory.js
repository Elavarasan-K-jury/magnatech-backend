const { DataTypes, Model } = require('sequelize')
const sequelize = require('../config/database')
const { encryptFields } = require('@aerospace/shared-utils')

class CalibrationHistory extends Model {}

CalibrationHistory.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    plantId: { type: DataTypes.UUID, allowNull: false, field: 'plant_id' },
    instrumentId: { type: DataTypes.STRING, allowNull: false, field: 'instrument_id' },
    calibrationDate: { type: DataTypes.DATEONLY, allowNull: false, field: 'calibration_date' },
    certNo: { type: DataTypes.STRING(500), allowNull: true, field: 'cert_no' },
    remarks: { type: DataTypes.STRING(500), allowNull: true, field: 'remarks' },
    certificateUrl: { type: DataTypes.STRING(500), allowNull: true, field: 'certificate_url' },
    certificateFileName: { type: DataTypes.STRING(500), allowNull: true, field: 'certificate_file_name' },
    enteredBy: { type: DataTypes.STRING(500), allowNull: true, field: 'entered_by' },
    nextDueDate: { type: DataTypes.DATEONLY, allowNull: true, field: 'next_due_date' },
  },
  { sequelize, tableName: 'calibration_history', paranoid: true }
)

encryptFields(CalibrationHistory, [
  'certNo', 'remarks', 'certificateUrl', 'certificateFileName', 'enteredBy',
])

module.exports = CalibrationHistory