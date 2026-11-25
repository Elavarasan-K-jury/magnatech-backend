const { DataTypes, Model } = require('sequelize')
const sequelize = require('../config/database')

class Project extends Model {}

Project.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    plantId: { type: DataTypes.UUID, allowNull: false, field: 'plant_id' },
    customerId: { type: DataTypes.UUID, allowNull: false, field: 'customer_id' },
    customerName: { type: DataTypes.STRING(500), allowNull: false, field: 'customer_name' },
    name: { type: DataTypes.STRING(200), allowNull: false, field: 'name' },
  },
  {
    sequelize,
    tableName: 'projects',
    paranoid: true,
    indexes: [
      { name: 'projects_plant_customer', fields: ['plant_id', 'customer_id'] },
      { name: 'projects_plant_name', fields: ['plant_id', 'name'] },
    ],
  }
)

module.exports = Project
