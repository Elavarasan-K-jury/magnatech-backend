const { DataTypes, Model } = require('sequelize')
const sequelize = require('../config/database')

class Notification extends Model {}

Notification.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    eventKey: { type: DataTypes.STRING(100), allowNull: false, field: 'event_key' },
    title: { type: DataTypes.STRING(300), allowNull: false },
    body: { type: DataTypes.STRING(500), allowNull: true },
    link: { type: DataTypes.STRING(500), allowNull: true },
    data: { type: DataTypes.JSONB, defaultValue: {}, field: 'data' },
    userId: { type: DataTypes.UUID, allowNull: false, field: 'user_id' },
    readAt: { type: DataTypes.DATE, allowNull: true, field: 'read_at' },
  },
  {
    sequelize,
    tableName: 'notifications',
    paranoid: true,
    indexes: [
      { fields: ['user_id', 'read_at'] },
      { fields: ['user_id', 'createdAt'] },
      { fields: ['event_key'] },
    ],
  }
)

module.exports = Notification
