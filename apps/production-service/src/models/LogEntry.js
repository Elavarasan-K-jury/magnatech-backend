const { DataTypes, Model } = require('sequelize')
const sequelize = require('../config/database')
const { encryptFields } = require('@aerospace/shared-utils')

class LogEntry extends Model {}

LogEntry.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    plantId: { type: DataTypes.UUID, allowNull: false, field: 'plant_id' },
    logNo: { type: DataTypes.STRING(100), allowNull: false, field: 'log_no' },
    date: { type: DataTypes.DATEONLY, allowNull: true, field: 'date' },
    endDate: { type: DataTypes.DATEONLY, allowNull: true, field: 'end_date' },
    routeCardNo: { type: DataTypes.STRING(100), allowNull: false, field: 'route_card_no' },
    operationDetail: { type: DataTypes.STRING(500), allowNull: true, field: 'operation_detail' },
    machine: { type: DataTypes.STRING(200), allowNull: true, field: 'machine' },
    operatorName: { type: DataTypes.STRING(500), allowNull: false, field: 'operator_name' },
    startTime: { type: DataTypes.STRING(50), allowNull: true, field: 'start_time' },
    endTime: { type: DataTypes.STRING(50), allowNull: true, field: 'end_time' },
    quantityProduced: { type: DataTypes.INTEGER, defaultValue: 0, field: 'quantity_produced' },
    quantityRejected: { type: DataTypes.INTEGER, allowNull: true, field: 'quantity_rejected' },
    rejectionReason: { type: DataTypes.TEXT, allowNull: true, field: 'rejection_reason' },
    remarks: { type: DataTypes.TEXT, allowNull: true, field: 'remarks' },
    acceptedQty: { type: DataTypes.INTEGER, allowNull: true, field: 'accepted_qty' },
    qaBy: { type: DataTypes.STRING(500), allowNull: true, field: 'qa_by' },
    qaAt: { type: DataTypes.DATE, allowNull: true, field: 'qa_at' },
  },
  { sequelize, tableName: 'log_entries', paranoid: true }
)

// AES-256-GCM encryption for PII and operational data
encryptFields(LogEntry, [
  'operatorName', 'operationDetail',
  'rejectionReason', 'remarks', 'qaBy',
])

module.exports = LogEntry
