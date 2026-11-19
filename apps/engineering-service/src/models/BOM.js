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
  },
  { sequelize, tableName: 'boms', paranoid: true }
)

module.exports = BOM
