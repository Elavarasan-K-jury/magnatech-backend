const { DataTypes, Model } = require('sequelize')
const sequelize = require('../config/database')
const { encryptFields } = require('@aerospace/shared-utils')

class PurchaseOrder extends Model {}

PurchaseOrder.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    plantId: { type: DataTypes.UUID, allowNull: false, field: 'plant_id' },
    poNumber: { type: DataTypes.STRING(100), allowNull: false, field: 'po_number' },
    supplierId: { type: DataTypes.UUID, allowNull: false, field: 'supplier_id' },
    poDate: { type: DataTypes.DATEONLY, allowNull: true, field: 'po_date' },
    supplierReference: { type: DataTypes.STRING(500), allowNull: true, field: 'supplier_reference' },
    supplierReferenceDate: { type: DataTypes.DATEONLY, allowNull: true, field: 'supplier_reference_date' },
    currency: { type: DataTypes.STRING(10), defaultValue: 'Rs', field: 'currency' },
    notes: { type: DataTypes.TEXT, allowNull: true },
    requiredDate: { type: DataTypes.DATEONLY, allowNull: true, field: 'required_date' },
    notLaterDate: { type: DataTypes.DATEONLY, allowNull: true, field: 'not_later_date' },
    status: { type: DataTypes.STRING(20), defaultValue: 'draft', field: 'status' },
    revision: { type: DataTypes.INTEGER, defaultValue: 1 },
    cgst: { type: DataTypes.DECIMAL(5, 2), allowNull: true, defaultValue: 0 },
    sgst: { type: DataTypes.DECIMAL(5, 2), allowNull: true, defaultValue: 0 },
    igst: { type: DataTypes.DECIMAL(5, 2), allowNull: true, defaultValue: 0 },
    totalPayableAmount: { type: DataTypes.DECIMAL(15, 2), allowNull: true, defaultValue: 0, field: 'total_payable_amount' },
    hasAdvancePayment: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false, field: 'has_advance_payment' },
    paidAmount: { type: DataTypes.DECIMAL(15, 2), allowNull: false, defaultValue: 0, field: 'paid_amount' },
    paymentStatus: { type: DataTypes.STRING(20), allowNull: false, defaultValue: 'unpaid', field: 'payment_status' },
    sameBillingShipping: { type: DataTypes.BOOLEAN, allowNull: true, defaultValue: true, field: 'same_billing_shipping' },
    shippingAddressLine1: { type: DataTypes.TEXT, allowNull: true, field: 'shipping_address_line1' },
    shippingAddressLine2: { type: DataTypes.TEXT, allowNull: true, field: 'shipping_address_line2' },
    shippingAddressLine3: { type: DataTypes.TEXT, allowNull: true, field: 'shipping_address_line3' },
    shippingAddressLine4: { type: DataTypes.TEXT, allowNull: true, field: 'shipping_address_line4' },
    shippingState: { type: DataTypes.STRING(100), allowNull: true, field: 'shipping_state' },
    shippingStateCode: { type: DataTypes.STRING(10), allowNull: true, field: 'shipping_state_code' },
    shippingGstin: { type: DataTypes.STRING(50), allowNull: true, field: 'shipping_gstin' },
    deliveryNote: { type: DataTypes.TEXT, allowNull: true, field: 'delivery_note' },
    transportMode: { type: DataTypes.STRING(100), allowNull: true, field: 'transport_mode' },
    paymentTerms: { type: DataTypes.STRING(200), allowNull: true, field: 'payment_terms' },
    selectedTermIds: {
      type: DataTypes.VIRTUAL,
      get() {
        const selections = this.getDataValue('termSelections') || this.get('termSelections')
        if (!selections || !Array.isArray(selections)) return []
        return selections.filter((s) => s.isChecked).map((s) => s.termId)
      },
    },
  },
  { sequelize, tableName: 'purchase_orders', paranoid: true }
)

encryptFields(PurchaseOrder, ['supplierReference', 'notes'])

module.exports = PurchaseOrder
