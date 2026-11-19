const { DataTypes, Model } = require('sequelize')
const sequelize = require('../config/database')
const { encryptFields } = require('@aerospace/shared-utils')

class SparesManagement extends Model {}

SparesManagement.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    plantId: { type: DataTypes.UUID, allowNull: false, field: 'plant_id' },
    sparePartId: { type: DataTypes.STRING, allowNull: false, field: 'spare_part_id' },
    sparePartName: { type: DataTypes.STRING, allowNull: false, field: 'spare_part_name' },
    linkedMachineId: { type: DataTypes.STRING, allowNull: true, field: 'linked_machine_id' },
    linkedMachineName: { type: DataTypes.STRING, allowNull: true, field: 'linked_machine_name' },
    quantityInStock: { type: DataTypes.DECIMAL, allowNull: true, field: 'quantity_in_stock' },
    unit: { type: DataTypes.STRING, allowNull: false },
    reorderLevel: { type: DataTypes.INTEGER, allowNull: true, field: 'reorder_level' },
    supplierName: { type: DataTypes.STRING(500), allowNull: true, field: 'supplier_name' },
    lastPurchaseDate: { type: DataTypes.DATEONLY, allowNull: true, field: 'last_purchase_date' },
    storageLocation: { type: DataTypes.STRING(500), allowNull: true, field: 'storage_location' },
    remarks: { type: DataTypes.STRING(500), allowNull: true },
  },
  { sequelize, tableName: 'spares_management', paranoid: true }
)

encryptFields(SparesManagement, ['supplierName', 'storageLocation', 'remarks'])

module.exports = SparesManagement
