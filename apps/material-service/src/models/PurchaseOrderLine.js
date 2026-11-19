const { DataTypes, Model } = require('sequelize')
const sequelize = require('../config/database')
const { encryptFields } = require('@aerospace/shared-utils')

class PurchaseOrderLine extends Model {}

PurchaseOrderLine.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    plantId: { type: DataTypes.UUID, allowNull: false, field: 'plant_id' },
    purchaseOrderId: { type: DataTypes.UUID, allowNull: false, field: 'purchase_order_id' },
    partNumber: { type: DataTypes.STRING(100), allowNull: true, field: 'part_number' },
    description: { type: DataTypes.TEXT, allowNull: true },
    revision: { type: DataTypes.STRING(50), allowNull: true },
    quantity: { type: DataTypes.DECIMAL(15, 4), allowNull: false },
    unit: { type: DataTypes.STRING(50), allowNull: true },
    requiredDate: { type: DataTypes.DATEONLY, allowNull: true, field: 'required_date' },
    note: { type: DataTypes.TEXT, allowNull: true },
    unitPrice: { type: DataTypes.DECIMAL(15, 2), allowNull: true, field: 'unit_price' },
    discount: { type: DataTypes.DECIMAL(15, 2), allowNull: true, defaultValue: 0 },
    taxableAmount: { type: DataTypes.DECIMAL(15, 2), allowNull: true, field: 'taxable_amount' },
    make: { type: DataTypes.STRING(200), allowNull: true },
    manufacturer: { type: DataTypes.STRING(200), allowNull: true },
  },
  { sequelize, tableName: 'purchase_order_lines', paranoid: true }
)

encryptFields(PurchaseOrderLine, ['description', 'note'])

module.exports = PurchaseOrderLine
