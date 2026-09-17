const { DataTypes, Model } = require('sequelize')
const sequelize = require('../config/database')

class Quotation extends Model {}

Quotation.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    quotationReference: { type: DataTypes.STRING(100), allowNull: false, field: 'quotation_reference' },
    date: { type: DataTypes.DATEONLY, allowNull: true, field: 'date' },
    customerName: { type: DataTypes.STRING(200), allowNull: false, field: 'customer_name' },
    partNumberName: { type: DataTypes.STRING(200), allowNull: true, field: 'part_number_name' },
    revision: { type: DataTypes.STRING(50), allowNull: true, field: 'revision' },
    quantity: { type: DataTypes.INTEGER, allowNull: true, field: 'quantity' },
    price: { type: DataTypes.DECIMAL(15, 2), allowNull: true, field: 'price' },
    leadTime: { type: DataTypes.STRING(100), allowNull: true, field: 'lead_time' },
    orderReceived: { type: DataTypes.BOOLEAN, defaultValue: false, field: 'order_received' },
  },
  { sequelize, tableName: 'quotations', paranoid: true, indexes: [{ unique: true, fields: ['quotation_reference'] }] }
)

module.exports = Quotation
