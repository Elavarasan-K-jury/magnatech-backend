const { DataTypes, Model } = require('sequelize')
const sequelize = require('../config/database')

class QuotationLine extends Model {}

QuotationLine.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    quotationId: { type: DataTypes.UUID, allowNull: false, field: 'quotation_id' },
    productNoName: { type: DataTypes.STRING(200), allowNull: false, field: 'product_no_name' },
    revision: { type: DataTypes.STRING(50), allowNull: true, field: 'revision' },
    quantity: { type: DataTypes.DECIMAL(15, 4), allowNull: true, field: 'quantity' },
    price: { type: DataTypes.DECIMAL(15, 4), allowNull: true, field: 'price' },
  },
  { sequelize, tableName: 'quotation_lines', paranoid: true }
)

module.exports = QuotationLine