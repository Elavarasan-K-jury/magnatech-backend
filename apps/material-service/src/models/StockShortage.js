'use strict'

const { DataTypes, Model } = require('sequelize')
const sequelize = require('../config/database')

class StockShortage extends Model {}

StockShortage.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    plantId: { type: DataTypes.UUID, allowNull: false, field: 'plant_id' },
    requirementId: { type: DataTypes.UUID, allowNull: true, field: 'requirement_id' },
    mrNumber: { type: DataTypes.STRING(100), allowNull: true, field: 'mr_number' },
    workOrderId: { type: DataTypes.UUID, allowNull: true, field: 'work_order_id' },
    workOrderBatchNumber: { type: DataTypes.STRING(100), allowNull: true, field: 'work_order_batch_number' },
    partNumber: { type: DataTypes.STRING(200), allowNull: false, field: 'part_number' },
    partName: { type: DataTypes.STRING(500), allowNull: true, field: 'part_name' },
    unit: { type: DataTypes.STRING(50), allowNull: true },
    productPartNo: { type: DataTypes.STRING(100), allowNull: true, field: 'product_part_no' },
    productPartName: { type: DataTypes.STRING(200), allowNull: true, field: 'product_part_name' },
    subAssemblyCode: { type: DataTypes.STRING(100), allowNull: true, field: 'sub_assembly_code' },
    subAssemblyName: { type: DataTypes.STRING(500), allowNull: true, field: 'sub_assembly_name' },
    subAssemblyBreakdown: { type: DataTypes.JSONB, allowNull: true, field: 'sub_assembly_breakdown' },
    requiredQty: { type: DataTypes.DECIMAL(15, 4), allowNull: false, defaultValue: 0, field: 'required_qty' },
    pendingQty: { type: DataTypes.DECIMAL(15, 4), allowNull: false, defaultValue: 0, field: 'pending_qty' },
    status: { type: DataTypes.STRING(20), allowNull: false, defaultValue: 'open' },
    poId: { type: DataTypes.UUID, allowNull: true, field: 'po_id' },
    poNumber: { type: DataTypes.STRING(100), allowNull: true, field: 'po_number' },
    inwardId: { type: DataTypes.UUID, allowNull: true, field: 'inward_id' },
    acceptedQty: { type: DataTypes.DECIMAL(15, 4), allowNull: false, defaultValue: 0, field: 'accepted_qty' },
    rejectedQty: { type: DataTypes.DECIMAL(15, 4), allowNull: false, defaultValue: 0, field: 'rejected_qty' },
    lastInspectedAt: { type: DataTypes.DATE, allowNull: true, field: 'last_inspected_at' },
  },
  {
    sequelize,
    tableName: 'stock_shortages',
    paranoid: false,
    indexes: [
      { fields: ['status'] },
      { fields: ['part_number'] },
      { fields: ['requirement_id'], unique: true },
    ],
  }
)

module.exports = StockShortage
