const { DataTypes, Model } = require('sequelize')
const sequelize = require('../config/database')
const { encryptFields } = require('@aerospace/shared-utils')

class PurchaseOrder extends Model {}

PurchaseOrder.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    poNumber: { type: DataTypes.STRING(100), allowNull: false, field: 'po_number' },
    supplierId: { type: DataTypes.UUID, allowNull: false, field: 'supplier_id' },
    poDate: { type: DataTypes.DATEONLY, allowNull: true, field: 'po_date' },
    supplierReference: { type: DataTypes.STRING(500), allowNull: true, field: 'supplier_reference' },
    supplierReferenceDate: { type: DataTypes.DATEONLY, allowNull: true, field: 'supplier_reference_date' },
    currency: { type: DataTypes.STRING(10), defaultValue: 'Rs', field: 'currency' },
    notes: { type: DataTypes.TEXT, allowNull: true },
    requiredDate: { type: DataTypes.DATEONLY, allowNull: true, field: 'required_date' },
    notLaterDate: { type: DataTypes.DATEONLY, allowNull: true, field: 'not_later_date' },
    status: { type: DataTypes.STRING(20), defaultValue: 'draft', field: 'status' },
    revision: { type: DataTypes.INTEGER, defaultValue: 1 },
    cgst: { type: DataTypes.DECIMAL(5, 2), allowNull: true, defaultValue: 0 },
    sgst: { type: DataTypes.DECIMAL(5, 2), allowNull: true, defaultValue: 0 },
    igst: { type: DataTypes.DECIMAL(5, 2), allowNull: true, defaultValue: 0 },
    totalPayableAmount: { type: DataTypes.DECIMAL(15, 2), allowNull: true, defaultValue: 0, field: 'total_payable_amount' },
    selectedTermIds: {
      type: DataTypes.VIRTUAL,
      get() {
        const selections = this.getDataValue('termSelections') || this.get('termSelections')
        if (!selections || !Array.isArray(selections)) return []
        return selections.filter((s) => s.isChecked).map((s) => s.termId)
      },
    },
  },
  { sequelize, tableName: 'purchase_orders', paranoid: true }
)

encryptFields(PurchaseOrder, ['supplierReference', 'notes'])

module.exports = PurchaseOrder
