const { DataTypes, Model } = require('sequelize')
const sequelize = require('../config/database')

class NotificationLog extends Model {}

NotificationLog.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    eventKey: { type: DataTypes.STRING(100), allowNull: false, field: 'event_key' },
    subject: { type: DataTypes.STRING(500), allowNull: false },
    recipients: { type: DataTypes.JSONB, defaultValue: [], field: 'recipients' },
    ccRecipients: { type: DataTypes.JSONB, defaultValue: [], field: 'cc_recipients' },
    status: { type: DataTypes.STRING(50), allowNull: false, defaultValue: 'pending' },
    error: { type: DataTypes.TEXT, allowNull: true },
    sentAt: { type: DataTypes.DATE, allowNull: true, field: 'sent_at' },
  },
  { sequelize, tableName: 'notification_logs', paranoid: true }
)

module.exports = NotificationLog
