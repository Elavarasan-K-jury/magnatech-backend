const { DataTypes, Model } = require('sequelize')
const sequelize = require('../config/database')

class DesignOutputDocumentRow extends Model {}

DesignOutputDocumentRow.init(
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
    slNo: { type: DataTypes.STRING(20), allowNull: true, field: 'sl_no' },
    sortOrder: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0, field: 'sort_order' },
    moduleKey: { type: DataTypes.STRING(100), allowNull: true, field: 'module_key' },
    documentTitle: { type: DataTypes.STRING(250), allowNull: false, field: 'document_title' },
    documentNo: { type: DataTypes.STRING(150), allowNull: true, field: 'document_no' },
    revision: { type: DataTypes.STRING(50), allowNull: true },
    documentDate: { type: DataTypes.DATEONLY, allowNull: true, field: 'document_date' },
    remarks: { type: DataTypes.TEXT, allowNull: true },
  },
  {
    sequelize,
    tableName: 'design_output_document_rows',
    paranoid: false,
    timestamps: true,
    underscored: true,
    indexes: [
      { name: 'design_output_document_rows_document_order', fields: ['document_id', 'sort_order'] },
      { name: 'design_output_document_rows_plant', fields: ['plant_id'] },
    ],
  }
)

module.exports = DesignOutputDocumentRow
