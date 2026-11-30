const { DataTypes, Model } = require('sequelize')
const sequelize = require('../config/database')
const { encryptFields } = require('@aerospace/shared-utils')

class OutsourcingOrder extends Model {}

OutsourcingOrder.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    plantId: { type: DataTypes.UUID, allowNull: false, field: 'plant_id' },
    outsourcingPoNumber: { type: DataTypes.STRING(100), allowNull: false, field: 'outsourcing_po_number' },
    rmPicklistNumber: { type: DataTypes.STRING(100), allowNull: true, field: 'rm_picklist_number' },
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
    sameBillingShipping: { type: DataTypes.BOOLEAN, allowNull: true, defaultValue: true, field: 'same_billing_shipping' },
    shippingAddressLine1: { type: DataTypes.TEXT, allowNull: true, field: 'shipping_address_line1' },
    shippingAddressLine2: { type: DataTypes.TEXT, allowNull: true, field: 'shipping_address_line2' },
    shippingAddressLine3: { type: DataTypes.TEXT, allowNull: true, field: 'shipping_address_line3' },
    shippingAddressLine4: { type: DataTypes.TEXT, allowNull: true, field: 'shipping_address_line4' },
    shippingState: { type: DataTypes.STRING(100), allowNull: true, field: 'shipping_state' },
    shippingStateCode: { type: DataTypes.STRING(10), allowNull: true, field: 'shipping_state_code' },
    shippingGstin: { type: DataTypes.STRING(20), allowNull: true, field: 'shipping_gstin' },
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
  {
    sequelize,
    tableName: 'outsourcing_orders',
    paranoid: true,
    indexes: [
      { name: 'outsourcing_orders_plant_po', fields: ['plant_id', 'outsourcing_po_number'] },
      { name: 'outsourcing_orders_rm_picklist_number', unique: true, fields: ['rm_picklist_number'] },
      { name: 'outsourcing_orders_supplier', fields: ['supplier_id'] },
      { name: 'outsourcing_orders_status', fields: ['status'] },
    ],
  }
)

encryptFields(OutsourcingOrder, ['supplierReference', 'notes'])

module.exports = OutsourcingOrder
