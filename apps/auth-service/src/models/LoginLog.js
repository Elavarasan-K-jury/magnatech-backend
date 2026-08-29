const { DataTypes, Model } = require('sequelize')
const sequelize = require('../config/database')
const { encryptFields } = require('@aerospace/shared-utils')

class LoginLog extends Model {}

LoginLog.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    userId: { type: DataTypes.UUID, allowNull: false, field: 'user_id' },
    email: { type: DataTypes.STRING(500), allowNull: false },
    ipAddress: { type: DataTypes.STRING(500), allowNull: true, field: 'ip_address' },
    userAgent: { type: DataTypes.TEXT, allowNull: true, field: 'user_agent' },
    loginMethod: { type: DataTypes.STRING(20), allowNull: false, field: 'login_method' },
    success: { type: DataTypes.BOOLEAN, defaultValue: true },
    logoutAt: { type: DataTypes.DATE, allowNull: true, field: 'logout_at' },
  },
  { sequelize, tableName: 'login_logs', timestamps: true, updatedAt: false }
)

// AES-256-GCM encryption for security-relevant fields
encryptFields(LoginLog, ['email', 'ipAddress', 'userAgent'])

module.exports = LoginLog
