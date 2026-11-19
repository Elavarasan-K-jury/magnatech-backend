const { DataTypes, Model } = require('sequelize')
const sequelize = require('../config/database')

class TrainingItem extends Model {}

TrainingItem.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    plantId: { type: DataTypes.UUID, allowNull: false, field: 'plant_id' },
    itemId: { type: DataTypes.STRING(50), allowNull: false, field: 'item_id' },
    name: { type: DataTypes.STRING(300), allowNull: false, field: 'name' },
    description: { type: DataTypes.TEXT, allowNull: true, field: 'description' },
    categoryId: { type: DataTypes.UUID, allowNull: true, field: 'category_id' },
    durationMinutes: { type: DataTypes.INTEGER, allowNull: true, field: 'duration_minutes' },
    documentUrl: { type: DataTypes.STRING(500), allowNull: true, field: 'document_url' },
    documentName: { type: DataTypes.STRING(300), allowNull: true, field: 'document_name' },
    videoUrl: { type: DataTypes.STRING(500), allowNull: true, field: 'video_url' },
    videoTitle: { type: DataTypes.STRING(300), allowNull: true, field: 'video_title' },
    thumbnailUrl: { type: DataTypes.STRING(500), allowNull: true, field: 'thumbnail_url' },
    tags: { type: DataTypes.JSONB, allowNull: true, defaultValue: [], field: 'tags' },
    status: { type: DataTypes.ENUM('draft', 'active', 'archived'), allowNull: false, defaultValue: 'draft', field: 'status' },
    createdBy: { type: DataTypes.UUID, allowNull: true, field: 'created_by' },
    updatedBy: { type: DataTypes.UUID, allowNull: true, field: 'updated_by' },
  },
  { sequelize, tableName: 'training_items', paranoid: true, indexes: [{ name: 'training_items_plant_item_id', unique: true, fields: ['plant_id', 'item_id'] }] }
)

module.exports = TrainingItem
