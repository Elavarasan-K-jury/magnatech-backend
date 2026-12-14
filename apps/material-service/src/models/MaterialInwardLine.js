const { DataTypes, Model } = require('sequelize')
const sequelize = require('../config/database')

class MaterialInwardLine extends Model {}

MaterialInwardLine.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    plantId: { type: DataTypes.UUID, allowNull: false, field: 'plant_id' },
    materialInwardId: { type: DataTypes.UUID, allowNull: false, field: 'material_inward_id' },
    partId: { type: DataTypes.UUID, allowNull: true, field: 'part_id' },
    materialCode: { type: DataTypes.STRING(100), allowNull: true, field: 'material_code' },
    quantity: { type: DataTypes.DECIMAL(15, 4), allowNull: false },
    unit: { type: DataTypes.STRING(50), allowNull: true },
    storageRackNo: { type: DataTypes.STRING(50), allowNull: true, field: 'storage_rack_no' },
    rmPricePerPiece: { type: DataTypes.DECIMAL(15, 4), allowNull: true, field: 'rm_price_per_piece' },
    heatCode: { type: DataTypes.STRING(100), allowNull: true, field: 'heat_code' },
    qtyAlreadyDispatched: { type: DataTypes.DECIMAL(15, 4), defaultValue: 0, field: 'qty_already_dispatched' },
    isChallanBillable: { type: DataTypes.BOOLEAN, defaultValue: false, field: 'is_challan_billable' },
  },
  { sequelize, tableName: 'material_inward_lines', paranoid: true }
)

module.exports = MaterialInwardLine
