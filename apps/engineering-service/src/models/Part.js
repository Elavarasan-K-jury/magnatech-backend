const { DataTypes, Model } = require('sequelize')
const sequelize = require('../config/database')
const { encryptFields } = require('@aerospace/shared-utils')

class Part extends Model {}

Part.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    partNo: { type: DataTypes.STRING(100), allowNull: false, field: 'part_no' },
    name: { type: DataTypes.STRING(500), allowNull: false, field: 'name' },
    revision: { type: DataTypes.STRING(50), allowNull: true, field: 'revision' },
    drawingNo: { type: DataTypes.STRING(100), allowNull: true, field: 'drawing_no' },
    drawingRevision: { type: DataTypes.STRING(50), allowNull: true, field: 'drawing_revision' },
    make: { type: DataTypes.JSON, allowNull: true, field: 'make' },
    manufacturingNo: { type: DataTypes.JSON, allowNull: true, field: 'manufacturing_no' },
    rmWeight: { type: DataTypes.DECIMAL(10, 3), allowNull: true, field: 'rm_weight' },
    finishedGoodsWeight: { type: DataTypes.DECIMAL(10, 3), allowNull: true, field: 'finished_goods_weight' },
    scrapWeight: { type: DataTypes.DECIMAL(10, 3), allowNull: true, field: 'scrap_weight' },
  },
  { sequelize, tableName: 'parts', paranoid: true }
)

// AES-256-GCM encryption for manufacturing IP
encryptFields(Part, ['name'])

module.exports = Part
