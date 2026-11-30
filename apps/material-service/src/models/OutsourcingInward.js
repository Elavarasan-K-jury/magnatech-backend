const { DataTypes, Model } = require('sequelize')
const sequelize = require('../config/database')
const { encryptFields } = require('@aerospace/shared-utils')

class OutsourcingInward extends Model {}

OutsourcingInward.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    plantId: { type: DataTypes.UUID, allowNull: false, field: 'plant_id' },
    outsourcingOrderId: { type: DataTypes.UUID, allowNull: false, field: 'outsourcing_order_id' },
    supplierId: { type: DataTypes.UUID, allowNull: true, field: 'supplier_id' },
    supplierName: { type: DataTypes.STRING(500), allowNull: false, field: 'supplier_name' },
    orderNumber: { type: DataTypes.STRING(100), allowNull: false, field: 'order_number' },
    dcReference: { type: DataTypes.STRING(100), allowNull: true, field: 'dc_reference' },
    dcDate: { type: DataTypes.DATEONLY, allowNull: true, field: 'dc_date' },
    status: { type: DataTypes.STRING(20), defaultValue: 'open', field: 'status' },
    notes: { type: DataTypes.TEXT, allowNull: true },
  },
  {
    sequelize,
    tableName: 'outsourcing_inwards',
    paranoid: true,
    indexes: [
      { name: 'outsourcing_inwards_order', fields: ['outsourcing_order_id'] },
      { name: 'outsourcing_inwards_supplier', fields: ['supplier_id'] },
    ],
  }
)

encryptFields(OutsourcingInward, ['supplierName', 'notes'])

module.exports = OutsourcingInward
