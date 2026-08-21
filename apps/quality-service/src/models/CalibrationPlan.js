const { DataTypes, Model } = require('sequelize')
const sequelize = require('../config/database')

class CalibrationPlan extends Model {}

CalibrationPlan.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    calibrationId: { type: DataTypes.STRING, allowNull: false, field: 'calibration_id' },
    instrumentId: { type: DataTypes.STRING, allowNull: false, field: 'instrument_id' },
    instrumentName: { type: DataTypes.STRING, allowNull: false, field: 'instrument_name' },
    agency: { type: DataTypes.STRING, allowNull: true, field: 'agency' },
    frequency: { type: DataTypes.STRING, allowNull: false, field: 'frequency' },
    lastCalibrationDate: { type: DataTypes.DATEONLY, allowNull: true, field: 'last_calibration_date' },
    nextDueDate: { type: DataTypes.DATEONLY, allowNull: true, field: 'next_due_date' },
    certNo: { type: DataTypes.STRING, allowNull: true, field: 'cert_no' },
    certificateUrl: { type: DataTypes.STRING, allowNull: true, field: 'certificate_url' },
    certificateFileName: { type: DataTypes.STRING, allowNull: true, field: 'certificate_file_name' },
    lastCalibratedBy: { type: DataTypes.STRING, allowNull: true, field: 'last_calibrated_by' },
    status: { type: DataTypes.STRING, allowNull: false, field: 'status' },
    remarks: { type: DataTypes.STRING, allowNull: true, field: 'remarks' },
  },
  { sequelize, tableName: 'calibration_plans', paranoid: true }
)

module.exports = CalibrationPlan
