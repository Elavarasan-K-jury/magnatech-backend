const { DataTypes, Model } = require('sequelize')
const sequelize = require('../config/database')

class MaterialRequirement extends Model {}

MaterialRequirement.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    plantId: { type: DataTypes.UUID, allowNull: false, field: 'plant_id' },
    mrNumber: { type: DataTypes.STRING(100), allowNull: true, field: 'mr_number' },
    workOrderId: { type: DataTypes.UUID, allowNull: true, field: 'work_order_id' },
    workOrderBatchNumber: { type: DataTypes.STRING(100), allowNull: true, field: 'work_order_batch_number' },
    batchNumber: { type: DataTypes.STRING(100), allowNull: true, field: 'batch_number' },
    workOrderDate: { type: DataTypes.DATEONLY, allowNull: true, field: 'work_order_date' },
    productPartNo: { type: DataTypes.STRING(100), allowNull: true, field: 'product_part_no' },
    productPartName: { type: DataTypes.STRING(200), allowNull: true, field: 'product_part_name' },
    componentPartNo: { type: DataTypes.STRING(100), allowNull: false, field: 'component_part_no' },
    componentPartName: { type: DataTypes.STRING(200), allowNull: true, field: 'component_part_name' },
    unit: { type: DataTypes.STRING(50), allowNull: true, field: 'unit' },
    subAssemblyId: { type: DataTypes.UUID, allowNull: true, field: 'sub_assembly_id' },
    subAssemblyCode: { type: DataTypes.STRING(100), allowNull: true, field: 'sub_assembly_code' },
    subAssemblyName: { type: DataTypes.STRING(500), allowNull: true, field: 'sub_assembly_name' },
    subAssemblyBreakdown: { type: DataTypes.JSONB, allowNull: true, field: 'sub_assembly_breakdown' },
    quantityRequired: { type: DataTypes.DECIMAL(15, 4), allowNull: false, field: 'quantity_required' },
    quantityTotal: { type: DataTypes.DECIMAL(15, 4), allowNull: false, field: 'quantity_total' },
    issuedQuantity: { type: DataTypes.DECIMAL(15, 4), allowNull: false, defaultValue: 0, field: 'issued_quantity' },
    status: { type: DataTypes.STRING(20), allowNull: false, defaultValue: 'Open', field: 'status' },
  },
  {
    sequelize,
    tableName: 'material_requirements',
    paranoid: true,
  }
)

module.exports = MaterialRequirement
