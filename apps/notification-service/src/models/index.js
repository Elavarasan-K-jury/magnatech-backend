const EmailConfig = require('./EmailConfig')
const NotificationPreference = require('./NotificationPreference')
const NotificationLog = require('./NotificationLog')
const sequelize = require('../config/database')

NotificationPreference.hasMany(NotificationLog, { foreignKey: 'eventKey', sourceKey: 'eventKey', as: 'logs' })

module.exports = { EmailConfig, NotificationPreference, NotificationLog, sequelize }
