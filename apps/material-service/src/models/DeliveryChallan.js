const { DataTypes, Model } = require('sequelize')
const sequelize = require('../config/database')
const { encryptFields } = require('@aerospace/shared-utils')

class DeliveryChallan extends Model {}

DeliveryChallan.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    plantId: { type: DataTypes.UUID, allowNull: false, field: 'plant_id' },
    dcNumber: { type: DataTypes.STRING(100), allowNull: false, field: 'dc_number' },
    direction: { type: DataTypes.STRING(20), allowNull: false, field: 'direction' },
    customerId: { type: DataTypes.UUID, allowNull: true, field: 'customer_id' },
    supplierId: { type: DataTypes.UUID, allowNull: true, field: 'supplier_id' },
    dcDate: { type: DataTypes.DATEONLY, allowNull: true, field: 'dc_date' },
    dcType: { type: DataTypes.STRING(100), allowNull: true, field: 'dc_type' },
    modeOfDispatch: { type: DataTypes.STRING(100), allowNull: true, field: 'mode_of_dispatch' },
    customerReference: { type: DataTypes.STRING(500), allowNull: true, field: 'customer_reference' },
    referenceDate: { type: DataTypes.DATEONLY, allowNull: true, field: 'reference_date' },
    generalComment: { type: DataTypes.TEXT, allowNull: true, field: 'general_comment' },
    status: { type: DataTypes.STRING(20), defaultValue: 'open', field: 'status' },
  },
  { sequelize, tableName: 'delivery_challans', paranoid: true }
)

encryptFields(DeliveryChallan, ['customerReference', 'generalComment'])

module.exports = DeliveryChallan
