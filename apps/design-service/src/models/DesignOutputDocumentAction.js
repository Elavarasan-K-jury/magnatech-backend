const { DataTypes, Model } = require('sequelize')
const sequelize = require('../config/database')

class DesignOutputDocumentAction extends Model {}

DesignOutputDocumentAction.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    plantId: { type: DataTypes.UUID, allowNull: false, field: 'plant_id' },
    documentId: {
      type: DataTypes.UUID,
      allowNull: false,
      field: 'document_id',
      references: { model: 'design_output_documents', key: 'id' },
      onDelete: 'CASCADE',
    },
    action: { type: DataTypes.STRING(30), allowNull: false },
    fromStatus: { type: DataTypes.STRING(30), allowNull: true, field: 'from_status' },
    toStatus: { type: DataTypes.STRING(30), allowNull: true, field: 'to_status' },
    userId: { type: DataTypes.UUID, allowNull: true, field: 'user_id' },
    userName: { type: DataTypes.STRING(200), allowNull: true, field: 'user_name' },
    userRole: { type: DataTypes.STRING(150), allowNull: true, field: 'user_role' },
    comments: { type: DataTypes.TEXT, allowNull: true },
  },
  {
    sequelize,
    tableName: 'design_output_document_actions',
    paranoid: false,
    timestamps: true,
    underscored: true,
    indexes: [
      { name: 'design_output_document_actions_document_created', fields: ['document_id', 'created_at'] },
      { name: 'design_output_document_actions_plant', fields: ['plant_id'] },
    ],
  }
)

module.exports = DesignOutputDocumentAction
