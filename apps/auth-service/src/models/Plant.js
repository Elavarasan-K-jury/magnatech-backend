const { DataTypes, Model } = require('sequelize')
const sequelize = require('../config/database')

class Plant extends Model {}

Plant.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    name: { type: DataTypes.STRING(200), allowNull: false },
    code: { type: DataTypes.STRING(50), allowNull: false },
    address: { type: DataTypes.TEXT, allowNull: true },
    city: { type: DataTypes.STRING(100), allowNull: true },
    state: { type: DataTypes.STRING(100), allowNull: true },
    country: { type: DataTypes.STRING(100), allowNull: true },
    pincode: { type: DataTypes.STRING(20), allowNull: true },
    phone: { type: DataTypes.STRING(30), allowNull: true },
    email: { type: DataTypes.STRING(200), allowNull: true },
    gstNumber: { type: DataTypes.STRING(50), allowNull: true, field: 'gst_number' },
    isActive: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true, field: 'is_active' },
    isHeadquarters: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false, field: 'is_headquarters' },
  },
  {
    sequelize,
    tableName: 'plants',
    paranoid: true,
    indexes: [
      { unique: true, fields: ['code'] },
      { fields: ['is_active'] },
      {
        name: 'plants_single_headquarters',
        unique: true,
        fields: ['is_headquarters'],
        where: { is_headquarters: true, deleted_at: null },
      },
    ],
  }
)

module.exports = Plant
