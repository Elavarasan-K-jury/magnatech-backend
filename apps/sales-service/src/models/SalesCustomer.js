const { DataTypes, Model } = require('sequelize')
const sequelize = require('../config/database')
const { encryptFields } = require('@aerospace/shared-utils')

class SalesCustomer extends Model {}

SalesCustomer.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    plantId: { type: DataTypes.UUID, allowNull: false, field: 'plant_id' },
    customerName: { type: DataTypes.STRING(500), allowNull: false, field: 'customer_name' },
    customerId: { type: DataTypes.STRING(100), allowNull: false, field: 'customer_id' },
    contactPerson1: { type: DataTypes.STRING(500), allowNull: false, field: 'contact_person_1' },
    contactPerson2: { type: DataTypes.STRING(500), allowNull: true, field: 'contact_person_2' },
    phone1: { type: DataTypes.STRING(500), allowNull: false, field: 'phone_1' },
    phone2: { type: DataTypes.STRING(500), allowNull: true, field: 'phone_2' },
    email1: { type: DataTypes.STRING(500), allowNull: true, field: 'email_1' },
    email2: { type: DataTypes.STRING(500), allowNull: true, field: 'email_2' },
    addressLine1: { type: DataTypes.STRING(500), allowNull: true, field: 'address_line_1' },
    addressLine2: { type: DataTypes.STRING(500), allowNull: true, field: 'address_line_2' },
    addressLine3: { type: DataTypes.STRING(500), allowNull: true, field: 'address_line_3' },
    addressLine4: { type: DataTypes.STRING(500), allowNull: true, field: 'address_line_4' },
    country: { type: DataTypes.STRING(500), allowNull: true, field: 'country' },
    pincode: { type: DataTypes.STRING(500), allowNull: true, field: 'pincode' },
    state: { type: DataTypes.STRING(500), allowNull: true, field: 'state' },
    sameBillingShipping: { type: DataTypes.BOOLEAN, allowNull: true, defaultValue: true, field: 'same_billing_shipping' },
    shippingAddressLine1: { type: DataTypes.STRING(500), allowNull: true, field: 'shipping_address_line_1' },
    shippingAddressLine2: { type: DataTypes.STRING(500), allowNull: true, field: 'shipping_address_line_2' },
    shippingAddressLine3: { type: DataTypes.STRING(500), allowNull: true, field: 'shipping_address_line_3' },
    shippingAddressLine4: { type: DataTypes.STRING(500), allowNull: true, field: 'shipping_address_line_4' },
    shippingCountry: { type: DataTypes.STRING(500), allowNull: true, field: 'shipping_country' },
    shippingPincode: { type: DataTypes.STRING(500), allowNull: true, field: 'shipping_pincode' },
    shippingState: { type: DataTypes.STRING(500), allowNull: true, field: 'shipping_state' },
    shippingGstinNo: { type: DataTypes.STRING(500), allowNull: true, field: 'shipping_gstin_no' },
    gstinNo: { type: DataTypes.STRING(500), allowNull: true, field: 'gstin_no' },
    panNo: { type: DataTypes.STRING(500), allowNull: true, field: 'pan_no' },
    isCustomerActive: { type: DataTypes.BOOLEAN, defaultValue: true, field: 'is_customer_active' },
    customerSegment: { type: DataTypes.STRING(100), allowNull: false, field: 'customer_segment' },
  },
  { sequelize, tableName: 'sales_customers', paranoid: true, indexes: [{ name: 'sales_customers_plant_customer', unique: true, fields: ['plant_id', 'customer_id'] }] }
)

// AES-256-GCM encryption for PII fields
encryptFields(SalesCustomer, [
  'customerName', 'contactPerson1', 'contactPerson2',
  'phone1', 'phone2', 'email1', 'email2',
  'addressLine1', 'addressLine2', 'addressLine3', 'addressLine4',
  'country', 'pincode', 'state',
  'shippingAddressLine1', 'shippingAddressLine2', 'shippingAddressLine3', 'shippingAddressLine4',
  'shippingCountry', 'shippingPincode', 'shippingState',
  'shippingGstinNo',
  'gstinNo', 'panNo',
])

module.exports = SalesCustomer
