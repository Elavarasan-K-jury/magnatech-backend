const { DataTypes, Model } = require('sequelize')
const sequelize = require('../config/database')

class CustomerOrderLine extends Model {}

CustomerOrderLine.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    plantId: { type: DataTypes.UUID, allowNull: false, field: 'plant_id' },
    customerOrderId: { type: DataTypes.UUID, allowNull: false, field: 'customer_order_id' },
    productId: { type: DataTypes.STRING(100), allowNull: true, field: 'product_id' },
    productNoName: { type: DataTypes.STRING(200), allowNull: false, field: 'product_no_name' },
    unit: { type: DataTypes.STRING(50), allowNull: true, field: 'unit' },
    revision: { type: DataTypes.STRING(50), allowNull: true, field: 'revision' },
    quantity: { type: DataTypes.INTEGER, allowNull: true, field: 'quantity' },
    price: { type: DataTypes.DECIMAL(15, 2), allowNull: true, field: 'price' },
    orderQuantity: { type: DataTypes.INTEGER, allowNull: true, field: 'order_quantity' },
    agreedQuantity: { type: DataTypes.INTEGER, allowNull: true, field: 'agreed_quantity' },
    agreedDate: { type: DataTypes.DATEONLY, allowNull: true, field: 'agreed_date' },
    deliveryDate: { type: DataTypes.DATEONLY, allowNull: true, field: 'delivery_date' },
    requiredDate: { type: DataTypes.DATEONLY, allowNull: true, field: 'required_date' },
    attachments: { type: DataTypes.JSONB, allowNull: true, defaultValue: [], field: 'attachments' },
  },
  { sequelize, tableName: 'customer_order_lines', paranoid: true }
)

module.exports = CustomerOrderLine