const { DataTypes, Model } = require('sequelize')
const sequelize = require('../config/database')

class OutsourcingInwardLine extends Model {}

OutsourcingInwardLine.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    plantId: { type: DataTypes.UUID, allowNull: false, field: 'plant_id' },
    outsourcingInwardId: { type: DataTypes.UUID, allowNull: false, field: 'outsourcing_inward_id' },
    outsourcingOrderLineId: { type: DataTypes.UUID, allowNull: false, field: 'outsourcing_order_line_id' },
    productId: { type: DataTypes.UUID, allowNull: true, field: 'product_id' },
    productNo: { type: DataTypes.STRING(100), allowNull: true, field: 'product_no' },
    productName: { type: DataTypes.STRING(500), allowNull: true, field: 'product_name' },
    subAssemblyId: { type: DataTypes.UUID, allowNull: true, field: 'sub_assembly_id' },
    subAssemblyCode: { type: DataTypes.STRING(100), allowNull: true, field: 'sub_assembly_code' },
    subAssemblyName: { type: DataTypes.STRING(500), allowNull: true, field: 'sub_assembly_name' },
    description: { type: DataTypes.TEXT, allowNull: true },
    revision: { type: DataTypes.STRING(50), allowNull: true },
    quantityOrdered: { type: DataTypes.DECIMAL(15, 4), allowNull: true, field: 'quantity_ordered' },
    quantityReceived: { type: DataTypes.DECIMAL(15, 4), allowNull: false, field: 'quantity_received' },
    unit: { type: DataTypes.STRING(50), allowNull: true },
    requiredDate: { type: DataTypes.DATEONLY, allowNull: true, field: 'required_date' },
    inspectionStatus: { type: DataTypes.STRING(20), allowNull: false, defaultValue: 'pending', field: 'inspection_status' },
    quantityAccepted: { type: DataTypes.DECIMAL(15, 4), allowNull: true, field: 'quantity_accepted' },
    quantityRejected: { type: DataTypes.DECIMAL(15, 4), allowNull: true, field: 'quantity_rejected' },
    rejectionReason: { type: DataTypes.STRING(500), allowNull: true, field: 'rejection_reason' },
    inspectedBy: { type: DataTypes.STRING(100), allowNull: true, field: 'inspected_by' },
    inspectedAt: { type: DataTypes.DATE, allowNull: true, field: 'inspected_at' },
  },
  {
    sequelize,
    tableName: 'outsourcing_inward_lines',
    paranoid: true,
    indexes: [
      { name: 'outsourcing_inward_lines_inward', fields: ['outsourcing_inward_id'] },
      { name: 'outsourcing_inward_lines_order_line', fields: ['outsourcing_order_line_id'] },
    ],
  }
)

module.exports = OutsourcingInwardLine
