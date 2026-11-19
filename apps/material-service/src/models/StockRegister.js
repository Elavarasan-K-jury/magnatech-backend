const { DataTypes, Model } = require('sequelize')
const sequelize = require('../config/database')
class StockRegister extends Model {}
StockRegister.init({
  id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
  plantId: { type: DataTypes.UUID, allowNull: false, field: 'plant_id' },
  partNumber: { type: DataTypes.STRING(200), allowNull: false, field: 'part_number' },
  description: { type: DataTypes.STRING(500), allowNull: true, field: 'description' },
  unit: { type: DataTypes.STRING(50), allowNull: true, field: 'unit' },
  locationBin: { type: DataTypes.STRING(100), allowNull: true, field: 'location_bin' },
  currentStock: { type: DataTypes.DECIMAL(15, 4), defaultValue: 0, field: 'current_stock' },
  reorderLevel: { type: DataTypes.DECIMAL(15, 4), allowNull: true, field: 'reorder_level' },
  lastUpdated: { type: DataTypes.DATE, allowNull: true, field: 'last_updated' },
  make: { type: DataTypes.STRING(200), allowNull: true },
  manufacturer: { type: DataTypes.STRING(200), allowNull: true },
}, { sequelize, tableName: 'stock_register', paranoid: true })
module.exports = StockRegister
