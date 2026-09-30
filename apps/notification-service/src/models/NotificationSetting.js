const { DataTypes, Model } = require('sequelize')
const sequelize = require('../config/database')

const SINGLETON_ID = '11111111-1111-1111-1111-111111111111'

class NotificationSetting extends Model {}

NotificationSetting.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    inAppEnabled: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true, field: 'in_app_enabled' },
  },
  { sequelize, tableName: 'notification_settings' }
)

module.exports = { NotificationSetting, SINGLETON_ID }
