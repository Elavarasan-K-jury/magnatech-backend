const { DataTypes, Model } = require('sequelize')
const sequelize = require('../config/database')

class EmailConfig extends Model {}

EmailConfig.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    smtpHost: { type: DataTypes.STRING(200), allowNull: false, field: 'smtp_host' },
    smtpPort: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 587, field: 'smtp_port' },
    smtpUser: { type: DataTypes.STRING(200), allowNull: false, field: 'smtp_user' },
    smtpPass: { type: DataTypes.STRING(500), allowNull: false, field: 'smtp_pass' },
    fromName: { type: DataTypes.STRING(200), allowNull: false, defaultValue: 'Aerospace ERP', field: 'from_name' },
    fromEmail: { type: DataTypes.STRING(200), allowNull: false, field: 'from_email' },
    useTls: { type: DataTypes.BOOLEAN, defaultValue: true, field: 'use_tls' },
    isActive: { type: DataTypes.BOOLEAN, defaultValue: true, field: 'is_active' },
  },
  { sequelize, tableName: 'email_configs', paranoid: true }
)

module.exports = EmailConfig
