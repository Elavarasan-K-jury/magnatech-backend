const { DataTypes, Model } = require('sequelize')
const sequelize = require('../config/database')
class Location extends Model {}
Location.init({
  id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
  plantId: { type: DataTypes.UUID, allowNull: false, field: 'plant_id' },
  name: { type: DataTypes.STRING(200), allowNull: false },
  code: { type: DataTypes.STRING(50), allowNull: true },
  description: { type: DataTypes.STRING(500), allowNull: true },
}, { sequelize, tableName: 'locations', paranoid: true })
module.exports = Location
