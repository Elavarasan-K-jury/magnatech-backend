const { DataTypes, Model } = require('sequelize')
const sequelize = require('../config/database')

class OutsourcingOrderLineMaterial extends Model {}

OutsourcingOrderLineMaterial.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    plantId: { type: DataTypes.UUID, allowNull: false, field: 'plant_id' },
    outsourcingOrderLineId: { type: DataTypes.UUID, allowNull: false, field: 'outsourcing_order_line_id' },
    partId: { type: DataTypes.UUID, allowNull: true, field: 'part_id' },
    partNo: { type: DataTypes.STRING(100), allowNull: false, field: 'part_no' },
    partName: { type: DataTypes.STRING(500), allowNull: true, field: 'part_name' },
    revision: { type: DataTypes.STRING(50), allowNull: true },
    make: { type: DataTypes.JSON, allowNull: true },
    manufacturingNo: { type: DataTypes.JSONB, allowNull: true, field: 'manufacturing_no' },
    quantityRequired: { type: DataTypes.DECIMAL(15, 4), allowNull: false, field: 'quantity_required' },
    unit: { type: DataTypes.STRING(50), allowNull: false },
    sequenceNo: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0, field: 'sequence_no' },
  },
  {
    sequelize,
    tableName: 'outsourcing_order_line_materials',
    paranoid: true,
    indexes: [
      { name: 'outsourcing_order_line_materials_line', fields: ['outsourcing_order_line_id'] },
      { name: 'outsourcing_order_line_materials_part', fields: ['part_id'] },
    ],
  }
)

module.exports = OutsourcingOrderLineMaterial
