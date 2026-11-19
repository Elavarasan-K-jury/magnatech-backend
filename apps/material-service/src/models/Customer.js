const { DataTypes, Model } = require('sequelize')
const sequelize = require('../config/database')
const { encryptFields } = require('@aerospace/shared-utils')

class Customer extends Model {}

Customer.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    plantId: { type: DataTypes.UUID, allowNull: false, field: 'plant_id' },
    name: { type: DataTypes.STRING(500), allowNull: false },
    code: { type: DataTypes.STRING(50), allowNull: false },
    contactPerson: { type: DataTypes.STRING(500), allowNull: true, field: 'contact_person' },
    email: { type: DataTypes.STRING(500), allowNull: true },
    phone: { type: DataTypes.STRING(500), allowNull: true },
    address: { type: DataTypes.TEXT, allowNull: true },
    taxId: { type: DataTypes.STRING(500), allowNull: true, field: 'tax_id' },
    isActive: { type: DataTypes.BOOLEAN, defaultValue: true, field: 'is_active' },
  },
  { sequelize, tableName: 'customers', paranoid: true, indexes: [{ name: 'customers_plant_code', unique: true, fields: ['plant_id', 'code'] }] }
)

// AES-256-GCM encryption for PII fields
encryptFields(Customer, ['name', 'contactPerson', 'email', 'phone', 'address', 'taxId'])

module.exports = Customer
