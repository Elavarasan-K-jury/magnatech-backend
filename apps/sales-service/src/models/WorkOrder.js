const { DataTypes, Model } = require('sequelize')
const sequelize = require('../config/database')

class WorkOrder extends Model {}

WorkOrder.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    plantId: { type: DataTypes.UUID, allowNull: false, field: 'plant_id' },
    customerOrderId: { type: DataTypes.STRING(100), allowNull: false, field: 'customer_order_id' },
    customerOrderNumber: { type: DataTypes.STRING(100), allowNull: true, field: 'customer_order_number' },
    productId: { type: DataTypes.STRING(100), allowNull: true, field: 'product_id' },
    date: { type: DataTypes.DATEONLY, allowNull: true, field: 'date' },
    workOrderBatchNumber: { type: DataTypes.STRING(100), allowNull: false, field: 'work_order_batch_number' },
    workOrderDate: { type: DataTypes.DATEONLY, allowNull: true, field: 'work_order_date' },
    partNumberName: { type: DataTypes.STRING(200), allowNull: true, field: 'part_number_name' },
    unit: { type: DataTypes.STRING(50), allowNull: true, field: 'unit' },
    revision: { type: DataTypes.STRING(50), allowNull: true, field: 'revision' },
    quantity: { type: DataTypes.INTEGER, allowNull: true, field: 'quantity' },
    deliveryDate: { type: DataTypes.DATEONLY, allowNull: true, field: 'delivery_date' },
  },
  { sequelize, tableName: 'work_orders', paranoid: true }
)

module.exports = WorkOrder
