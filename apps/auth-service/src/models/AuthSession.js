const { DataTypes, Model } = require('sequelize')
const sequelize = require('../config/database')

/**
 * Single active session per user (auth_sessions).
 *
 * Source of truth for "one login = one device": every access/refresh token
 * carries the session id (`sid` claim); issuing a new session revokes all
 * previous ones. All services validate the sid on every authenticated request.
 *
 * Token *hashes* are stored for tracking/forensics — raw tokens never touch
 * the database.
 */
class AuthSession extends Model {}

AuthSession.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    userId: { type: DataTypes.UUID, allowNull: false, field: 'user_id' },
    accessTokenHash: { type: DataTypes.STRING(64), allowNull: false, field: 'access_token_hash' },
    refreshTokenHash: { type: DataTypes.STRING(64), allowNull: false, field: 'refresh_token_hash' },
    ipAddress: { type: DataTypes.STRING(64), allowNull: true, field: 'ip_address' },
    userAgent: { type: DataTypes.TEXT, allowNull: true, field: 'user_agent' },
    lastUsedAt: { type: DataTypes.DATE, allowNull: true, field: 'last_used_at' },
    expiresAt: { type: DataTypes.DATE, allowNull: false, field: 'expires_at' },
    revokedAt: { type: DataTypes.DATE, allowNull: true, field: 'revoked_at' },
  },
  {
    sequelize,
    tableName: 'auth_sessions',
    timestamps: true,
    indexes: [
      { name: 'auth_sessions_refresh_token_hash_key', fields: ['refresh_token_hash'], unique: true },
      { fields: ['user_id'] },
      { fields: ['expires_at'] },
    ],
  }
)

module.exports = AuthSession
