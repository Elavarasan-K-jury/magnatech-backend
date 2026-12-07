const { DataTypes, Model } = require('sequelize')
const sequelize = require('../config/database')

class SubAssembly extends Model {}

SubAssembly.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    plantId: { type: DataTypes.UUID, allowNull: false, field: 'plant_id' },
    productId: { type: DataTypes.UUID, allowNull: false, field: 'product_id' },
    code: { type: DataTypes.STRING(100), allowNull: false, field: 'code' },
    name: { type: DataTypes.STRING(200), allowNull: false, field: 'name' },
    revision: { type: DataTypes.STRING, allowNull: true, field: 'revision' },
    status: { type: DataTypes.STRING(20), allowNull: false, defaultValue: 'Active', field: 'status' },
  },
  {
    sequelize,
    tableName: 'sub_assemblies',
    paranoid: true,
    indexes: [
      { name: 'sub_assemblies_plant_product', fields: ['plant_id', 'product_id'] },
    ],
  }
)

module.exports = SubAssembly
