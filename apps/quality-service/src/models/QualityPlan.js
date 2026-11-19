const { DataTypes, Model } = require('sequelize')
const sequelize = require('../config/database')

class QualityPlan extends Model {}

QualityPlan.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    plantId: { type: DataTypes.UUID, allowNull: false, field: 'plant_id' },
    planId: { type: DataTypes.STRING, allowNull: false, field: 'plan_id' },
    productPartNo: { type: DataTypes.STRING, allowNull: false, field: 'product_part_no' },
    productName: { type: DataTypes.STRING(200), allowNull: true, field: 'product_name' },
    revision: { type: DataTypes.STRING(50), allowNull: true, field: 'revision' },
    processId: { type: DataTypes.STRING(100), allowNull: true, field: 'process_id' },
    processName: { type: DataTypes.STRING(200), allowNull: true, field: 'process_name' },
    samplesRequired: { type: DataTypes.INTEGER, allowNull: true, defaultValue: null, field: 'samples_required' },
    finalInspection: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false, field: 'final_inspection' },
  },
  { sequelize, tableName: 'quality_plans', paranoid: true }
)

module.exports = QualityPlan