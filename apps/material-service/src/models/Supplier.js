const { DataTypes, Model } = require('sequelize')
const sequelize = require('../config/database')

class Supplier extends Model {}

Supplier.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    name: { type: DataTypes.STRING(200), allowNull: false },
    code: { type: DataTypes.STRING(50), allowNull: false, unique: true },
    contactPerson: { type: DataTypes.STRING(200), allowNull: true, field: 'contact_person' },
    email: { type: DataTypes.STRING(255), allowNull: true },
    phone: { type: DataTypes.STRING(50), allowNull: true },
    address: { type: DataTypes.TEXT, allowNull: true },
    taxId: { type: DataTypes.STRING(50), allowNull: true, field: 'tax_id' },
    gstDocUrl: { type: DataTypes.STRING(500), allowNull: true, field: 'gst_doc_url' },
    panDocUrl: { type: DataTypes.STRING(500), allowNull: true, field: 'pan_doc_url' },
    isActive: { type: DataTypes.BOOLEAN, defaultValue: true, field: 'is_active' },
  },
  { sequelize, tableName: 'suppliers', paranoid: true }
)

module.exports = Supplier
