const { DataTypes, Model } = require('sequelize')
const sequelize = require('../config/database')
const { encryptFields } = require('@aerospace/shared-utils')

class CalibrationPlan extends Model {}

CalibrationPlan.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    plantId: { type: DataTypes.UUID, allowNull: false, field: 'plant_id' },
    calibrationId: { type: DataTypes.STRING, allowNull: false, field: 'calibration_id' },
    instrumentId: { type: DataTypes.STRING, allowNull: false, field: 'instrument_id' },
    instrumentName: { type: DataTypes.STRING, allowNull: false, field: 'instrument_name' },
    agency: { type: DataTypes.STRING(500), allowNull: true, field: 'agency' },
    frequency: { type: DataTypes.STRING, allowNull: false, field: 'frequency' },
    lastCalibrationDate: { type: DataTypes.DATEONLY, allowNull: true, field: 'last_calibration_date' },
    nextDueDate: { type: DataTypes.DATEONLY, allowNull: true, field: 'next_due_date' },
    certNo: { type: DataTypes.STRING(500), allowNull: true, field: 'cert_no' },
    certificateUrl: { type: DataTypes.STRING(500), allowNull: true, field: 'certificate_url' },
    certificateFileName: { type: DataTypes.STRING(500), allowNull: true, field: 'certificate_file_name' },
    lastCalibratedBy: { type: DataTypes.STRING(500), allowNull: true, field: 'last_calibrated_by' },
    status: { type: DataTypes.STRING, allowNull: false, field: 'status' },
    remarks: { type: DataTypes.STRING(500), allowNull: true, field: 'remarks' },
  },
  { sequelize, tableName: 'calibration_plans', paranoid: true }
)

encryptFields(CalibrationPlan, [
  'agency', 'certNo', 'certificateUrl', 'certificateFileName',
  'lastCalibratedBy', 'remarks',
])

module.exports = CalibrationPlan
