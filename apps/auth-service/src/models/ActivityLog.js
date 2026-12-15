const { DataTypes, Model } = require('sequelize')
const sequelize = require('../config/database')
const { encryptFields } = require('@aerospace/shared-utils')

class ActivityLog extends Model {}

ActivityLog.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    userId: { type: DataTypes.UUID, allowNull: true, field: 'user_id' },
    roleSlug: { type: DataTypes.STRING(100), allowNull: true, field: 'role_slug' },
    departmentId: { type: DataTypes.UUID, allowNull: true, field: 'department_id' },
    plantId: { type: DataTypes.UUID, allowNull: true, field: 'plant_id' },
    service: { type: DataTypes.STRING(50), allowNull: false },
    module: { type: DataTypes.STRING(100), allowNull: false },
    action: { type: DataTypes.STRING(40), allowNull: false },
    method: { type: DataTypes.STRING(10), allowNull: false },
    path: { type: DataTypes.TEXT, allowNull: false },
    statusCode: { type: DataTypes.INTEGER, allowNull: true, field: 'status_code' },
    success: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
    durationMs: { type: DataTypes.INTEGER, allowNull: true, field: 'duration_ms' },
    ipAddress: { type: DataTypes.STRING(500), allowNull: true, field: 'ip_address' },
    userAgent: { type: DataTypes.TEXT, allowNull: true, field: 'user_agent' },
    sessionId: { type: DataTypes.UUID, allowNull: true, field: 'session_id' },
    requestId: { type: DataTypes.UUID, allowNull: true, field: 'request_id' },
    details: { type: DataTypes.JSONB, allowNull: true },
    occurredAt: {
      type: DataTypes.DATE,
      allowNull: false,
      field: 'occurred_at',
      defaultValue: DataTypes.NOW,
    },
  },
  {
    sequelize,
    tableName: 'activity_logs',
    timestamps: false,
    paranoid: false,
    indexes: [
      { fields: ['occurred_at'], name: 'activity_logs_occurred_at' },
      { fields: ['user_id', 'occurred_at'], name: 'activity_logs_user_occurred_at' },
      { fields: ['module', 'occurred_at'], name: 'activity_logs_module_occurred_at' },
      { fields: ['action', 'occurred_at'], name: 'activity_logs_action_occurred_at' },
      { fields: ['success', 'occurred_at'], name: 'activity_logs_success_occurred_at' },
    ],
  }
)

encryptFields(ActivityLog, ['ipAddress', 'userAgent'])

module.exports = ActivityLog
