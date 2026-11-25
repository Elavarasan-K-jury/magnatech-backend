const { DataTypes, Model } = require('sequelize')
const sequelize = require('../config/database')

class SubAssemblyMaterial extends Model {}

SubAssemblyMaterial.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    plantId: { type: DataTypes.UUID, allowNull: false, field: 'plant_id' },
    subAssemblyId: { type: DataTypes.UUID, allowNull: false, field: 'sub_assembly_id' },
    partId: { type: DataTypes.UUID, allowNull: false, field: 'part_id' },
    partNo: { type: DataTypes.STRING(100), allowNull: false, field: 'part_no' },
    partName: { type: DataTypes.STRING(500), allowNull: false, field: 'part_name' },
    quantityRequired: { type: DataTypes.DECIMAL(15, 4), allowNull: false, field: 'quantity_required' },
    unit: { type: DataTypes.STRING(50), allowNull: false, field: 'unit' },
    sequenceNo: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0, field: 'sequence_no' },
  },
  {
    sequelize,
    tableName: 'sub_assembly_materials',
    paranoid: true,
    indexes: [
      { name: 'sub_assembly_materials_sub', fields: ['sub_assembly_id'] },
      { name: 'sub_assembly_materials_part', fields: ['part_id'] },
    ],
  }
)

module.exports = SubAssemblyMaterial
