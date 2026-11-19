const { DataTypes, Model } = require('sequelize')
const sequelize = require('../config/database')

class BatchEvent extends Model {}

BatchEvent.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    plantId: { type: DataTypes.UUID, allowNull: false, field: 'plant_id' },
    batchId: { type: DataTypes.UUID, allowNull: false, field: 'batch_id' },
    eventType: { type: DataTypes.STRING(50), allowNull: false, field: 'event_type' },
    description: { type: DataTypes.TEXT, allowNull: true },
    userId: { type: DataTypes.UUID, allowNull: true, field: 'user_id' },
    metadata: { type: DataTypes.JSONB, allowNull: true },
  },
  { sequelize, tableName: 'batch_events', timestamps: true, updatedAt: false }
)

module.exports = BatchEvent
