const { DataTypes, Model } = require('sequelize')
const sequelize = require('../config/database')

class Product extends Model {}

Product.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    plantId: { type: DataTypes.UUID, allowNull: false, field: 'plant_id' },
    productNo: { type: DataTypes.STRING(100), allowNull: false, field: 'product_no' },
    internalPn: { type: DataTypes.STRING(100), allowNull: true, field: 'internal_pn' },
    name: { type: DataTypes.STRING(200), allowNull: false, field: 'name' },
    unit: { type: DataTypes.STRING(50), allowNull: false, defaultValue: 'pcs', field: 'unit' },
    revision: { type: DataTypes.STRING(50), allowNull: true, field: 'revision' },
    drawingNo: { type: DataTypes.STRING(100), allowNull: true, field: 'drawing_no' },
    drawingRevision: { type: DataTypes.STRING(50), allowNull: true, field: 'drawing_revision' },
    processSheet: { type: DataTypes.STRING(200), allowNull: true, field: 'process_sheet' },
    processSheetRevision: { type: DataTypes.STRING(50), allowNull: true, field: 'process_sheet_revision' },
    drawingFileUrl: { type: DataTypes.STRING(500), allowNull: true, field: 'drawing_file_url' },
    drawingFileName: { type: DataTypes.STRING(200), allowNull: true, field: 'drawing_file_name' },
    processSheetFileUrl: { type: DataTypes.STRING(500), allowNull: true, field: 'process_sheet_file_url' },
    processSheetFileName: { type: DataTypes.STRING(200), allowNull: true, field: 'process_sheet_file_name' },
    approvalStatus: { type: DataTypes.STRING(20), allowNull: false, defaultValue: 'Pending', field: 'approval_status' },
    status: { type: DataTypes.STRING(20), allowNull: false, defaultValue: 'Active', field: 'status' },
    sourceOrderNumber: { type: DataTypes.STRING(100), allowNull: true, field: 'source_order_number' },
    sourceCustomer: { type: DataTypes.STRING(200), allowNull: true, field: 'source_customer' },
    rmWeight: { type: DataTypes.DECIMAL(10, 3), allowNull: true, field: 'rm_weight' },
    finishedGoodsWeight: { type: DataTypes.DECIMAL(10, 3), allowNull: true, field: 'finished_goods_weight' },
    scrapWeight: { type: DataTypes.DECIMAL(10, 3), allowNull: true, field: 'scrap_weight' },
  },
  { sequelize, tableName: 'products', paranoid: true }
)

module.exports = Product
