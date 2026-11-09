const { DataTypes, Model } = require('sequelize')
const sequelize = require('../config/database')
const { encryptFields } = require('@aerospace/shared-utils')

class User extends Model {}

User.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    email: { type: DataTypes.STRING(500), allowNull: false },
    passwordHash: { type: DataTypes.STRING(255), allowNull: false, field: 'password_hash' },
    firstName: { type: DataTypes.STRING(500), allowNull: false, field: 'first_name' },
    lastName: { type: DataTypes.STRING(500), allowNull: false, field: 'last_name' },
    employeeCode: { type: DataTypes.STRING(500), allowNull: true, field: 'employee_code' },
    level: { type: DataTypes.STRING(100), allowNull: true, field: 'level' },
    departmentId: { type: DataTypes.UUID, allowNull: false, field: 'department_id' },
    roleId: { type: DataTypes.UUID, allowNull: false, field: 'role_id' },
    isActive: { type: DataTypes.BOOLEAN, defaultValue: true, field: 'is_active' },
    isVerified: { type: DataTypes.BOOLEAN, defaultValue: false, field: 'is_verified' },
    dateOfBirth: { type: DataTypes.DATEONLY, allowNull: true, field: 'date_of_birth' },
    avatarUrl: { type: DataTypes.STRING(500), allowNull: true, field: 'avatar_url' },
    aboutMe: { type: DataTypes.TEXT, allowNull: true, field: 'about_me' },
    lastLoginAt: { type: DataTypes.DATE, allowNull: true, field: 'last_login_at' },
    themeMode: { type: DataTypes.STRING(20), allowNull: true, defaultValue: 'dark', field: 'theme_mode' },
    themeColor: { type: DataTypes.STRING(20), allowNull: true, defaultValue: 'gold', field: 'theme_color' },
    allowedIps: { type: DataTypes.JSONB, allowNull: true, defaultValue: [], field: 'allowed_ips' },
    ipRestrictionEnabled: { type: DataTypes.BOOLEAN, defaultValue: false, field: 'ip_restriction_enabled' },
    whatsappSupportVisible: { type: DataTypes.BOOLEAN, defaultValue: false, field: 'whatsapp_support_visible' },
    mustChangePassword: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false, field: 'must_change_password' },
  },
  { sequelize, tableName: 'users', paranoid: true, indexes: [{ unique: true, fields: ['email'] }, { unique: true, fields: ['employee_code'] }] }
)

// AES-256-GCM encryption for PII fields
encryptFields(User, ['firstName', 'lastName', 'employeeCode', 'aboutMe'])

module.exports = User
