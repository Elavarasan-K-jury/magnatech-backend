const { DataTypes, Model } = require('sequelize')
const sequelize = require('../config/database')

class OrderRegister extends Model {}

OrderRegister.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    plantId: { type: DataTypes.UUID, allowNull: false, field: 'plant_id' },
    orderNumber: { type: DataTypes.STRING(100), allowNull: false, field: 'order_number' },
    customerId: { type: DataTypes.UUID, allowNull: true, field: 'customer_id' },
    contractRef: { type: DataTypes.STRING(100), allowNull: true, field: 'contract_ref' },
    description: { type: DataTypes.TEXT, allowNull: true },
    quantity: { type: DataTypes.DECIMAL(15, 4), allowNull: false },
    unit: { type: DataTypes.STRING(20), allowNull: true },
    expectedDate: { type: DataTypes.DATEONLY, allowNull: true, field: 'expected_date' },
    status: { type: DataTypes.STRING(20), defaultValue: 'pending', field: 'status' },
    notes: { type: DataTypes.TEXT, allowNull: true },
  },
  { sequelize, tableName: 'order_registers', paranoid: true }
)

module.exports = OrderRegister
