const { DataTypes, Model } = require('sequelize')
const sequelize = require('../config/database')
const { encryptFields } = require('@aerospace/shared-utils')

class Supplier extends Model {}

Supplier.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    plantId: { type: DataTypes.UUID, allowNull: false, field: 'plant_id' },
    name: { type: DataTypes.STRING(500), allowNull: false },
    code: { type: DataTypes.STRING(50), allowNull: false },
    contactPerson: { type: DataTypes.STRING(500), allowNull: true, field: 'contact_person' },
    email: { type: DataTypes.STRING(500), allowNull: true },
    phone: { type: DataTypes.STRING(500), allowNull: true },
    address: { type: DataTypes.TEXT, allowNull: true },
    addressLine1: { type: DataTypes.TEXT, allowNull: true, field: 'address_line_1' },
    addressLine2: { type: DataTypes.TEXT, allowNull: true, field: 'address_line_2' },
    addressLine3: { type: DataTypes.TEXT, allowNull: true, field: 'address_line_3' },
    addressLine4: { type: DataTypes.TEXT, allowNull: true, field: 'address_line_4' },
    taxId: { type: DataTypes.STRING(500), allowNull: true, field: 'tax_id' },
    gstDocUrl: { type: DataTypes.STRING(500), allowNull: true, field: 'gst_doc_url' },
    panDocUrl: { type: DataTypes.STRING(500), allowNull: true, field: 'pan_doc_url' },
    registrationFormUrl: { type: DataTypes.STRING(500), allowNull: true, field: 'registration_form_url' },
    isActive: { type: DataTypes.BOOLEAN, defaultValue: true, field: 'is_active' },
    supplierScope: { type: DataTypes.STRING(100), allowNull: true, field: 'supplier_scope' },
  },
  { sequelize, tableName: 'suppliers', paranoid: true, indexes: [{ name: 'suppliers_plant_code', unique: true, fields: ['plant_id', 'code'] }] }
)

// AES-256-GCM encryption for PII fields
encryptFields(Supplier, [
  'name', 'contactPerson', 'email', 'phone',
  'address', 'addressLine1', 'addressLine2', 'addressLine3', 'addressLine4',
  'taxId',
])

module.exports = Supplier
