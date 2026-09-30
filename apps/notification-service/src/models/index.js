const EmailConfig = require('./EmailConfig')
const NotificationPreference = require('./NotificationPreference')
const NotificationLog = require('./NotificationLog')
const Notification = require('./Notification')
const { NotificationSetting, SINGLETON_ID } = require('./NotificationSetting')
const sequelize = require('../config/database')

NotificationPreference.hasMany(NotificationLog, { foreignKey: 'eventKey', sourceKey: 'eventKey', as: 'logs' })

module.exports = { EmailConfig, NotificationPreference, NotificationLog, Notification, NotificationSetting, SINGLETON_ID, sequelize }
