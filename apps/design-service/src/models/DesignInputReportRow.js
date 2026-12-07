const { DataTypes, Model } = require('sequelize')
const sequelize = require('../config/database')

class DesignInputReportRow extends Model {}

DesignInputReportRow.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    plantId: { type: DataTypes.UUID, allowNull: false, field: 'plant_id' },
    reportId: {
      type: DataTypes.UUID,
      allowNull: false,
      field: 'report_id',
      references: { model: 'design_input_reports', key: 'id' },
      onDelete: 'CASCADE',
    },
    section: { type: DataTypes.STRING(30), allowNull: false },
    slNo: { type: DataTypes.STRING(20), allowNull: true, field: 'sl_no' },
    sortOrder: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0, field: 'sort_order' },
    data: { type: DataTypes.JSONB, allowNull: false, defaultValue: {} },
  },
  {
    sequelize,
    tableName: 'design_input_report_rows',
    paranoid: false,
    timestamps: true,
    underscored: true,
    indexes: [
      { name: 'design_input_report_rows_report_section_order', fields: ['report_id', 'section', 'sort_order'] },
      { name: 'design_input_report_rows_plant', fields: ['plant_id'] },
    ],
  }
)

module.exports = DesignInputReportRow
