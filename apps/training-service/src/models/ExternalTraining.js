const { DataTypes, Model } = require('sequelize')
const sequelize = require('../config/database')
const { encryptFields } = require('@aerospace/shared-utils')

class ExternalTraining extends Model {}

ExternalTraining.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    plantId: { type: DataTypes.UUID, allowNull: false, field: 'plant_id' },
    topic: { type: DataTypes.STRING(500), allowNull: false, field: 'topic' },
    trainingDate: { type: DataTypes.DATEONLY, allowNull: false, field: 'training_date' },
    durationHours: { type: DataTypes.DECIMAL(6, 2), allowNull: true, field: 'duration_hours' },
    faculties: { type: DataTypes.JSONB, allowNull: true, field: 'faculties' },
    attendees: { type: DataTypes.JSONB, allowNull: true, field: 'attendees' },
    evaluationMethod: { type: DataTypes.STRING(255), allowNull: true, field: 'evaluation_method' },
    scoringEthos: { type: DataTypes.TEXT, allowNull: true, field: 'scoring_ethos' },
    score: { type: DataTypes.DECIMAL(6, 2), allowNull: true, field: 'score' },
    passingScore: { type: DataTypes.DECIMAL(6, 2), allowNull: true, field: 'passing_score' },
    effectiveness: { type: DataTypes.ENUM('excellent', 'good', 'average', 'poor'), allowNull: true, field: 'effectiveness' },
    evaluatedBy: { type: DataTypes.STRING(500), allowNull: true, field: 'evaluated_by' },
    remarks: { type: DataTypes.TEXT, allowNull: true, field: 'remarks' },
    certificateIssuedBy: { type: DataTypes.STRING(500), allowNull: true, field: 'certificate_issued_by' },
    certificateUrl: { type: DataTypes.STRING(1000), allowNull: true, field: 'certificate_url' },
    certificateFileName: { type: DataTypes.STRING(500), allowNull: true, field: 'certificate_file_name' },
    status: { type: DataTypes.ENUM('scheduled', 'completed', 'cancelled'), allowNull: false, defaultValue: 'completed', field: 'status' },
    createdBy: { type: DataTypes.STRING(500), allowNull: true, field: 'created_by' },
  },
  {
    sequelize,
    tableName: 'external_trainings',
    paranoid: true,
    underscored: true,
  }
)

encryptFields(ExternalTraining, ['remarks'])

module.exports = ExternalTraining