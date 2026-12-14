const { DataTypes, Model } = require('sequelize')
const sequelize = require('../config/database')

class QuotationLine extends Model {}

QuotationLine.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    plantId: { type: DataTypes.UUID, allowNull: false, field: 'plant_id' },
    quotationId: { type: DataTypes.UUID, allowNull: false, field: 'quotation_id' },
    productId: { type: DataTypes.STRING(100), allowNull: true, field: 'product_id' },
    productNoName: { type: DataTypes.STRING(200), allowNull: false, field: 'product_no_name' },
    unit: { type: DataTypes.STRING(50), allowNull: true, field: 'unit' },
    revision: { type: DataTypes.STRING(50), allowNull: true, field: 'revision' },
    quantity: { type: DataTypes.INTEGER, allowNull: true, field: 'quantity' },
    price: { type: DataTypes.DECIMAL(15, 2), allowNull: true, field: 'price' },
    leadTime: { type: DataTypes.STRING(100), allowNull: true, field: 'lead_time' },
    orderReceived: { type: DataTypes.BOOLEAN, defaultValue: false, field: 'order_received' },
  },
  { sequelize, tableName: 'quotation_lines', paranoid: true }
)

module.exports = QuotationLine