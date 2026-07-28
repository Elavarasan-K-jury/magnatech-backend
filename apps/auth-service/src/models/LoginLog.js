const { DataTypes, Model } = require('sequelize')
const sequelize = require('../config/database')

class LoginLog extends Model {}

LoginLog.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    userId: { type: DataTypes.UUID, allowNull: false, field: 'user_id' },
    email: { type: DataTypes.STRING(255), allowNull: false },
    ipAddress: { type: DataTypes.STRING(45), allowNull: true, field: 'ip_address' },
    userAgent: { type: DataTypes.TEXT, allowNull: true, field: 'user_agent' },
    loginMethod: { type: DataTypes.STRING(20), allowNull: false, field: 'login_method' },
    success: { type: DataTypes.BOOLEAN, defaultValue: true },
    logoutAt: { type: DataTypes.DATE, allowNull: true, field: 'logout_at' },
  },
  { sequelize, tableName: 'login_logs', timestamps: true, updatedAt: false }
)

module.exports = LoginLog
