const { DataTypes, Model } = require('sequelize')
const sequelize = require('../config/database')

class SaleInvoice extends Model {}

SaleInvoice.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    plantId: { type: DataTypes.UUID, allowNull: false, field: 'plant_id' },
    invoiceNumber: { type: DataTypes.STRING(100), allowNull: false, field: 'invoice_number' },
    date: { type: DataTypes.DATEONLY, allowNull: true, field: 'date' },
    poReference: { type: DataTypes.STRING(100), allowNull: true, field: 'po_reference' },
    customerName: { type: DataTypes.STRING(200), allowNull: false, field: 'customer_name' },
    workOrderBatchNumber: { type: DataTypes.STRING(100), allowNull: true, field: 'work_order_batch_number' },
    partNumberName: { type: DataTypes.STRING(200), allowNull: true, field: 'part_number_name' },
    quantity: { type: DataTypes.INTEGER, allowNull: true, field: 'quantity' },
    amount: { type: DataTypes.DECIMAL(15, 4), allowNull: true, field: 'amount' },

    billingName: { type: DataTypes.STRING(200), allowNull: true, field: 'billing_name' },
    billingLine1: { type: DataTypes.STRING(500), allowNull: true, field: 'billing_line1' },
    billingLine2: { type: DataTypes.STRING(500), allowNull: true, field: 'billing_line2' },
    billingCity: { type: DataTypes.STRING(200), allowNull: true, field: 'billing_city' },
    billingState: { type: DataTypes.STRING(100), allowNull: true, field: 'billing_state' },
    billingStateCode: { type: DataTypes.STRING(10), allowNull: true, field: 'billing_state_code' },
    billingPincode: { type: DataTypes.STRING(20), allowNull: true, field: 'billing_pincode' },
    billingGstin: { type: DataTypes.STRING(30), allowNull: true, field: 'billing_gstin' },

    shippingName: { type: DataTypes.STRING(200), allowNull: true, field: 'shipping_name' },
    shippingLine1: { type: DataTypes.STRING(500), allowNull: true, field: 'shipping_line1' },
    shippingLine2: { type: DataTypes.STRING(500), allowNull: true, field: 'shipping_line2' },
    shippingCity: { type: DataTypes.STRING(200), allowNull: true, field: 'shipping_city' },
    shippingState: { type: DataTypes.STRING(100), allowNull: true, field: 'shipping_state' },
    shippingStateCode: { type: DataTypes.STRING(10), allowNull: true, field: 'shipping_state_code' },
    shippingPincode: { type: DataTypes.STRING(20), allowNull: true, field: 'shipping_pincode' },
    shippingGstin: { type: DataTypes.STRING(30), allowNull: true, field: 'shipping_gstin' },

    taxMode: { type: DataTypes.STRING(10), allowNull: true, field: 'tax_mode' },
    totalTaxable: { type: DataTypes.DECIMAL(15, 2), allowNull: false, defaultValue: 0, field: 'total_taxable' },
    totalDiscount: { type: DataTypes.DECIMAL(15, 2), allowNull: false, defaultValue: 0, field: 'total_discount' },
    cgst: { type: DataTypes.DECIMAL(15, 2), allowNull: false, defaultValue: 0, field: 'cgst' },
    sgst: { type: DataTypes.DECIMAL(15, 2), allowNull: false, defaultValue: 0, field: 'sgst' },
    igst: { type: DataTypes.DECIMAL(15, 2), allowNull: false, defaultValue: 0, field: 'igst' },
    cess: { type: DataTypes.DECIMAL(15, 2), allowNull: false, defaultValue: 0, field: 'cess' },
    otherCharges: { type: DataTypes.DECIMAL(15, 2), allowNull: false, defaultValue: 0, field: 'other_charges' },
    totalAmount: { type: DataTypes.DECIMAL(15, 2), allowNull: false, defaultValue: 0, field: 'total_amount' },

    notes: { type: DataTypes.TEXT, allowNull: true, field: 'notes' },
    status: { type: DataTypes.STRING(30), allowNull: false, defaultValue: 'draft', field: 'status' },
  },
  { sequelize, tableName: 'sale_invoices', paranoid: true }
)

module.exports = SaleInvoice
