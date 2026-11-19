const { DataTypes, Model } = require('sequelize')
const sequelize = require('../config/database')
class MaterialReturnedNote extends Model {}
MaterialReturnedNote.init({
  id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
  plantId: { type: DataTypes.UUID, allowNull: false, field: 'plant_id' },
  returnNoteNo: { type: DataTypes.STRING(100), allowNull: false, field: 'return_note_no' },
  date: { type: DataTypes.DATEONLY, allowNull: true, field: 'date' },
  mrNumber: { type: DataTypes.STRING(100), allowNull: true, field: 'mr_number' },
  mrRequirementId: { type: DataTypes.UUID, allowNull: true, field: 'mr_requirement_id' },
  workOrderBatchNumber: { type: DataTypes.STRING(100), allowNull: true, field: 'work_order_batch_number' },
  productPartNo: { type: DataTypes.STRING(200), allowNull: true, field: 'product_part_no' },
  componentPartNo: { type: DataTypes.STRING(200), allowNull: false, field: 'component_part_no' },
  componentPartName: { type: DataTypes.STRING(500), allowNull: true, field: 'component_part_name' },
  unit: { type: DataTypes.STRING(50), allowNull: true, field: 'unit' },
  quantityRequired: { type: DataTypes.DECIMAL(15, 4), allowNull: true, field: 'quantity_required' },
  quantityIssued: { type: DataTypes.DECIMAL(15, 4), allowNull: true, field: 'quantity_issued' },
  quantityReturned: { type: DataTypes.DECIMAL(15, 4), allowNull: false, field: 'quantity_returned' },
  reason: { type: DataTypes.STRING(500), allowNull: true, field: 'reason' },
  remarks: { type: DataTypes.STRING(500), allowNull: true, field: 'remarks' },
}, { sequelize, tableName: 'material_returned_notes', paranoid: true })
module.exports = MaterialReturnedNote