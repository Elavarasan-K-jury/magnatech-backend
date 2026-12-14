'use strict'

const { DataTypes, Model } = require('sequelize')
const sequelize = require('../config/database')

class PurchaseOrderPayment extends Model {}

PurchaseOrderPayment.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    plantId: { type: DataTypes.UUID, allowNull: false, field: 'plant_id' },
    purchaseOrderId: { type: DataTypes.UUID, allowNull: false, field: 'purchase_order_id' },
    paymentType: { type: DataTypes.STRING(20), allowNull: false, field: 'payment_type' },
    amount: { type: DataTypes.DECIMAL(15, 2), allowNull: false },
    paymentDate: { type: DataTypes.DATEONLY, allowNull: true, field: 'payment_date' },
    reference: { type: DataTypes.STRING(100), allowNull: true },
    notes: { type: DataTypes.TEXT, allowNull: true },
    createdBy: { type: DataTypes.UUID, allowNull: true, field: 'created_by' },
  },
  {
    sequelize,
    tableName: 'purchase_order_payments',
    paranoid: true,
    indexes: [
      { fields: ['purchase_order_id'] },
      { fields: ['payment_type'] },
    ],
  }
)

module.exports = PurchaseOrderPayment
