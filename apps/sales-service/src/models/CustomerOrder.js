const { DataTypes, Model } = require('sequelize')
const sequelize = require('../config/database')

class CustomerOrder extends Model {}

CustomerOrder.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    plantId: { type: DataTypes.UUID, allowNull: false, field: 'plant_id' },
    orderNumber: { type: DataTypes.STRING(100), allowNull: false, field: 'order_number' },
    date: { type: DataTypes.DATEONLY, allowNull: true, field: 'date' },
    customerName: { type: DataTypes.STRING(200), allowNull: false, field: 'customer_name' },
    quotationReference: { type: DataTypes.STRING(100), allowNull: true, field: 'quotation_reference' },
    productId: { type: DataTypes.STRING(100), allowNull: true, field: 'product_id' },
    partNumberName: { type: DataTypes.STRING(200), allowNull: true, field: 'part_number_name' },
    revision: { type: DataTypes.STRING(50), allowNull: true, field: 'revision' },
    quantity: { type: DataTypes.INTEGER, allowNull: true, field: 'quantity' },
    price: { type: DataTypes.DECIMAL(15, 4), allowNull: true, field: 'price' },
    orderQuantity: { type: DataTypes.DECIMAL(15, 4), allowNull: true, field: 'order_quantity' },
    agreedQuantity: { type: DataTypes.DECIMAL(15, 4), allowNull: true, field: 'agreed_quantity' },
    agreedDate: { type: DataTypes.DATEONLY, allowNull: true, field: 'agreed_date' },
    deliveryDate: { type: DataTypes.DATEONLY, allowNull: true, field: 'delivery_date' },
    requiredDate: { type: DataTypes.DATEONLY, allowNull: true, field: 'required_date' },
    isRepeatOrder: { type: DataTypes.BOOLEAN, defaultValue: false, field: 'is_repeat_order' },
  },
  { sequelize, tableName: 'customer_orders', paranoid: true }
)

module.exports = CustomerOrder
