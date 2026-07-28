const { DataTypes, Model } = require('sequelize')
const sequelize = require('../config/database')

class QualityPlan extends Model {}

QualityPlan.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    planId: { type: DataTypes.STRING, allowNull: false, field: 'plan_id' },
    productPartNo: { type: DataTypes.STRING, allowNull: false, field: 'product_part_no' },
    revision: { type: DataTypes.STRING, allowNull: true, field: 'revision' },
    characteristic: { type: DataTypes.STRING, allowNull: false, field: 'characteristic' },
    specification: { type: DataTypes.STRING, allowNull: true, field: 'specification' },
    tolerance: { type: DataTypes.STRING, allowNull: true, field: 'tolerance' },
    inspectionStage: { type: DataTypes.STRING, allowNull: false, field: 'inspection_stage' },
    instrumentRequired: { type: DataTypes.STRING, allowNull: true, field: 'instrument_required' },
    samplingPlan: { type: DataTypes.STRING, allowNull: true, field: 'sampling_plan' },
    remarks: { type: DataTypes.STRING, allowNull: true, field: 'remarks' },
  },
  { sequelize, tableName: 'quality_plans', paranoid: true }
)

module.exports = QualityPlan
