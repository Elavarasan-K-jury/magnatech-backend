const { DataTypes, Model } = require('sequelize')
const sequelize = require('../config/database')

class NotificationPreference extends Model {}

NotificationPreference.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    eventKey: { type: DataTypes.STRING(100), allowNull: false, field: 'event_key' },
    label: { type: DataTypes.STRING(200), allowNull: false },
    category: { type: DataTypes.STRING(100), allowNull: false, defaultValue: 'general' },
    isEnabled: { type: DataTypes.BOOLEAN, defaultValue: true, field: 'is_enabled' },
    recipients: { type: DataTypes.JSONB, defaultValue: [], field: 'recipients' },
    ccRecipients: { type: DataTypes.JSONB, defaultValue: [], field: 'cc_recipients' },
    subjectTemplate: { type: DataTypes.STRING(500), allowNull: true, field: 'subject_template' },
    description: { type: DataTypes.TEXT, allowNull: true },
  },
  { sequelize, tableName: 'notification_preferences', paranoid: true, indexes: [{ unique: true, fields: ['event_key'] }] }
)

module.exports = NotificationPreference
