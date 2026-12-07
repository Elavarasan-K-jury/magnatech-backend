const { DataTypes, Model } = require('sequelize')
const sequelize = require('../config/database')

class BOM extends Model {}

BOM.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    plantId: { type: DataTypes.UUID, allowNull: false, field: 'plant_id' },
    productPartId: { type: DataTypes.STRING(100), allowNull: false, field: 'product_part_id' },
    productPartNo: { type: DataTypes.STRING(100), allowNull: true, field: 'product_part_no' },
    productPartType: { type: DataTypes.STRING(50), allowNull: true, field: 'product_part_type' },
    componentPartId: { type: DataTypes.STRING(100), allowNull: false, field: 'component_part_id' },
    componentPartNo: { type: DataTypes.STRING(100), allowNull: true, field: 'component_part_no' },
    componentPartName: { type: DataTypes.STRING(200), allowNull: true, field: 'component_part_name' },
    quantityRequired: { type: DataTypes.DECIMAL(15, 4), allowNull: false, field: 'quantity_required' },
    unit: { type: DataTypes.STRING(50), allowNull: true, field: 'unit' },
    revision: { type: DataTypes.STRING(50), allowNull: true, field: 'revision' },
    componentRevision: { type: DataTypes.STRING(50), allowNull: true, field: 'component_revision' },
    subAssemblyId: { type: DataTypes.UUID, allowNull: true, field: 'sub_assembly_id' },
    subAssemblyCode: { type: DataTypes.STRING(100), allowNull: true, field: 'sub_assembly_code' },
    subAssemblyName: { type: DataTypes.STRING(500), allowNull: true, field: 'sub_assembly_name' },
    subAssemblyQty: { type: DataTypes.DECIMAL(15, 4), allowNull: true, field: 'sub_assembly_qty' },
    sequenceNo: { type: DataTypes.INTEGER, allowNull: true, field: 'sequence_no' },
    status: { type: DataTypes.STRING(20), allowNull: false, defaultValue: 'Active', field: 'status' },
  },
  {
    sequelize,
    tableName: 'boms',
    paranoid: true,
    indexes: [
      { name: 'boms_sub_assembly', fields: ['sub_assembly_id'] },
    ],
  }
)

module.exports = BOM
