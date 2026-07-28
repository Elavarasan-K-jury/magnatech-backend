const { DataTypes, Model } = require('sequelize')
const sequelize = require('../config/database')

class Product extends Model {}

Product.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    productNo: { type: DataTypes.STRING(100), allowNull: false, field: 'product_no' },
    name: { type: DataTypes.STRING(200), allowNull: false, field: 'name' },
    revision: { type: DataTypes.STRING(50), allowNull: true, field: 'revision' },
    drawingNo: { type: DataTypes.STRING(100), allowNull: true, field: 'drawing_no' },
    drawingRevision: { type: DataTypes.STRING(50), allowNull: true, field: 'drawing_revision' },
    processSheet: { type: DataTypes.STRING(200), allowNull: true, field: 'process_sheet' },
    processSheetRevision: { type: DataTypes.STRING(50), allowNull: true, field: 'process_sheet_revision' },
  },
  { sequelize, tableName: 'products', paranoid: true }
)

module.exports = Product
