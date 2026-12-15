const { DataTypes, Model } = require('sequelize')
const sequelize = require('../config/database')

class QualityPlanLine extends Model {}

QualityPlanLine.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    plantId: { type: DataTypes.UUID, allowNull: false, field: 'plant_id' },
    qualityPlanId: {
      type: DataTypes.UUID, allowNull: false, field: 'quality_plan_id',
      references: { model: 'quality_plans', key: 'id' }, onDelete: 'CASCADE',
    },
    sequenceNo: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0, field: 'sequence_no' },
    balloonNo: { type: DataTypes.STRING(50), allowNull: true, field: 'balloon_no' },
    zone: { type: DataTypes.STRING(50), allowNull: true, field: 'zone' },
    dimnDesc: { type: DataTypes.TEXT, allowNull: true, field: 'dimn_desc' },
    characteristic: { type: DataTypes.STRING(200), allowNull: false, field: 'characteristic' },
    basicDimn: { type: DataTypes.STRING(50), allowNull: true, field: 'basic_dimn' },
    unit: { type: DataTypes.STRING(50), allowNull: true, field: 'unit' },
    tolLower: { type: DataTypes.STRING(50), allowNull: true, field: 'tol_lower' },
    tolUpper: { type: DataTypes.STRING(50), allowNull: true, field: 'tol_upper' },
    instrumentRequired: { type: DataTypes.STRING(200), allowNull: true, field: 'instrument_required' },
  },
  { sequelize, tableName: 'quality_plan_lines', paranoid: true }
)

module.exports = QualityPlanLine