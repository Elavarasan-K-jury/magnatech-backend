const { DataTypes, Model } = require('sequelize')
const sequelize = require('../config/database')

class DeliveryChallanLine extends Model {}

DeliveryChallanLine.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    plantId: { type: DataTypes.UUID, allowNull: false, field: 'plant_id' },
    deliveryChallanId: { type: DataTypes.UUID, allowNull: false, field: 'delivery_challan_id' },
    sourceChallanLineId: { type: DataTypes.UUID, allowNull: true, field: 'source_challan_line_id' },
    description: { type: DataTypes.TEXT, allowNull: true },
    quantity: { type: DataTypes.DECIMAL(15, 4), allowNull: false },
    remarks: { type: DataTypes.TEXT, allowNull: true },
  },
  { sequelize, tableName: 'delivery_challan_lines', paranoid: true }
)

module.exports = DeliveryChallanLine
