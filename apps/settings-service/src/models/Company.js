const { DataTypes, Model } = require('sequelize')
const sequelize = require('../config/database')

class Company extends Model {}

Company.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    name: { type: DataTypes.STRING(200), allowNull: true },
    address: { type: DataTypes.TEXT, allowNull: true },
    pincode: { type: DataTypes.STRING(20), allowNull: true },
    state: { type: DataTypes.STRING(100), allowNull: true },
    country: { type: DataTypes.STRING(100), allowNull: true },
    logoUrl: { type: DataTypes.STRING(500), allowNull: true, field: 'logo_url' },
    logoUrlDark: { type: DataTypes.STRING(500), allowNull: true, field: 'logo_url_dark' },
    gstNumber: { type: DataTypes.STRING(50), allowNull: true, field: 'gst_number' },
    email: { type: DataTypes.STRING(200), allowNull: true },
    phone: { type: DataTypes.STRING(30), allowNull: true },
    facilityLabelSingular: { type: DataTypes.STRING(50), allowNull: false, defaultValue: 'Plant', field: 'facility_label_singular' },
    facilityLabelPlural: { type: DataTypes.STRING(50), allowNull: false, defaultValue: 'Plants', field: 'facility_label_plural' },
  },
  { sequelize, tableName: 'companies', paranoid: true }
)

module.exports = Company
