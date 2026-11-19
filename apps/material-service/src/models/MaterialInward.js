const { DataTypes, Model } = require('sequelize')
const sequelize = require('../config/database')

class MaterialInward extends Model {}

MaterialInward.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    plantId: { type: DataTypes.UUID, allowNull: false, field: 'plant_id' },
    challanNo: { type: DataTypes.STRING(100), allowNull: false, field: 'challan_no' },
    challanDate: { type: DataTypes.DATEONLY, allowNull: true, field: 'challan_date' },
    customerId: { type: DataTypes.UUID, allowNull: true, field: 'customer_id' },
    materialType: { type: DataTypes.STRING(100), allowNull: true, field: 'material_type' },
    exciseChallanNo: { type: DataTypes.STRING(100), allowNull: true, field: 'excise_challan_no' },
    exciseChallanDate: { type: DataTypes.DATEONLY, allowNull: true, field: 'excise_challan_date' },
    status: { type: DataTypes.STRING(20), defaultValue: 'open', field: 'status' },
    notes: { type: DataTypes.TEXT, allowNull: true },
  },
  { sequelize, tableName: 'material_inwards', paranoid: true }
)

module.exports = MaterialInward
