const { DataTypes, Model } = require('sequelize')
const sequelize = require('../config/database')
const { encryptFields } = require('@aerospace/shared-utils')

class OutsourcingOrderLine extends Model {}

OutsourcingOrderLine.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    plantId: { type: DataTypes.UUID, allowNull: false, field: 'plant_id' },
    outsourcingOrderId: { type: DataTypes.UUID, allowNull: false, field: 'outsourcing_order_id' },
    productId: { type: DataTypes.UUID, allowNull: false, field: 'product_id' },
    productNo: { type: DataTypes.STRING(100), allowNull: true, field: 'product_no' },
    productName: { type: DataTypes.STRING(500), allowNull: true, field: 'product_name' },
    subAssemblyId: { type: DataTypes.UUID, allowNull: false, field: 'sub_assembly_id' },
    subAssemblyCode: { type: DataTypes.STRING(100), allowNull: true, field: 'sub_assembly_code' },
    subAssemblyName: { type: DataTypes.STRING(500), allowNull: true, field: 'sub_assembly_name' },
    description: { type: DataTypes.TEXT, allowNull: true },
    revision: { type: DataTypes.STRING(50), allowNull: true },
    quantity: { type: DataTypes.DECIMAL(15, 4), allowNull: false },
    unit: { type: DataTypes.STRING(50), allowNull: true },
    requiredDate: { type: DataTypes.DATEONLY, allowNull: true, field: 'required_date' },
    note: { type: DataTypes.TEXT, allowNull: true },
    unitPrice: { type: DataTypes.DECIMAL(15, 2), allowNull: true, field: 'unit_price' },
    discount: { type: DataTypes.DECIMAL(15, 2), allowNull: true, defaultValue: 0 },
    taxableAmount: { type: DataTypes.DECIMAL(15, 2), allowNull: true, field: 'taxable_amount' },
  },
  {
    sequelize,
    tableName: 'outsourcing_order_lines',
    paranoid: true,
    indexes: [
      { name: 'outsourcing_order_lines_order', fields: ['outsourcing_order_id'] },
      { name: 'outsourcing_order_lines_sub_assembly', fields: ['sub_assembly_id'] },
    ],
  }
)

encryptFields(OutsourcingOrderLine, ['description', 'note'])

module.exports = OutsourcingOrderLine
