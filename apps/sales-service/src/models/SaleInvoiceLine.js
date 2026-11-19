const { DataTypes, Model } = require('sequelize')
const sequelize = require('../config/database')

class SaleInvoiceLine extends Model {}

SaleInvoiceLine.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    plantId: { type: DataTypes.UUID, allowNull: false, field: 'plant_id' },
    saleInvoiceId: { type: DataTypes.UUID, allowNull: false, field: 'sale_invoice_id' },
    sequenceNo: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 1, field: 'sequence_no' },
    description: { type: DataTypes.STRING(500), allowNull: false, field: 'description' },
    hsnSac: { type: DataTypes.STRING(30), allowNull: true, field: 'hsn_sac' },
    unit: { type: DataTypes.STRING(30), allowNull: true, field: 'unit' },
    quantity: { type: DataTypes.DECIMAL(15, 3), allowNull: false, defaultValue: 0, field: 'quantity' },
    unitPrice: { type: DataTypes.DECIMAL(15, 2), allowNull: false, defaultValue: 0, field: 'unit_price' },
    discountPercent: { type: DataTypes.DECIMAL(5, 2), allowNull: false, defaultValue: 0, field: 'discount_percent' },
    taxableAmount: { type: DataTypes.DECIMAL(15, 2), allowNull: false, defaultValue: 0, field: 'taxable_amount' },
    taxRate: { type: DataTypes.DECIMAL(5, 2), allowNull: false, defaultValue: 0, field: 'tax_rate' },
    taxAmount: { type: DataTypes.DECIMAL(15, 2), allowNull: false, defaultValue: 0, field: 'tax_amount' },
    lineTotal: { type: DataTypes.DECIMAL(15, 2), allowNull: false, defaultValue: 0, field: 'line_total' },
  },
  { sequelize, tableName: 'sale_invoice_lines', paranoid: true }
)

module.exports = SaleInvoiceLine
