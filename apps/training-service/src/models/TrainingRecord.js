const { DataTypes, Model } = require('sequelize')
const sequelize = require('../config/database')

class TrainingRecord extends Model {}

TrainingRecord.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    plantId: { type: DataTypes.UUID, allowNull: false, field: 'plant_id' },
    assignmentId: { type: DataTypes.UUID, allowNull: false, field: 'assignment_id' },
    trainingItemId: { type: DataTypes.UUID, allowNull: false, field: 'training_item_id' },
    userId: { type: DataTypes.UUID, allowNull: false, field: 'user_id' },
    status: { type: DataTypes.ENUM('not_started', 'in_progress', 'completed', 'failed'), allowNull: false, defaultValue: 'not_started', field: 'status' },
    startedAt: { type: DataTypes.DATE, allowNull: true, field: 'started_at' },
    completedAt: { type: DataTypes.DATE, allowNull: true, field: 'completed_at' },
    score: { type: DataTypes.INTEGER, allowNull: true, field: 'score' },
    timeSpentMinutes: { type: DataTypes.INTEGER, allowNull: true, field: 'time_spent_minutes' },
    notes: { type: DataTypes.TEXT, allowNull: true, field: 'notes' },
    documentViewed: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false, field: 'document_viewed' },
    videoWatched: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false, field: 'video_watched' },
    videoWatchPercent: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0, field: 'video_watch_percent' },
  },
  { sequelize, tableName: 'training_records', paranoid: true }
)

module.exports = TrainingRecord
