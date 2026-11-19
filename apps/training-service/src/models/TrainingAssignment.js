const { DataTypes, Model } = require('sequelize')
const sequelize = require('../config/database')

class TrainingAssignment extends Model {}

TrainingAssignment.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    plantId: { type: DataTypes.UUID, allowNull: false, field: 'plant_id' },
    assignmentId: { type: DataTypes.STRING(50), allowNull: false, field: 'assignment_id' },
    trainingPlanId: { type: DataTypes.UUID, allowNull: true, field: 'training_plan_id' },
    trainingItemId: { type: DataTypes.UUID, allowNull: true, field: 'training_item_id' },
    userId: { type: DataTypes.UUID, allowNull: false, field: 'user_id' },
    userName: { type: DataTypes.STRING(200), allowNull: true, field: 'user_name' },
    assignedBy: { type: DataTypes.UUID, allowNull: true, field: 'assigned_by' },
    assignedByName: { type: DataTypes.STRING(200), allowNull: true, field: 'assigned_by_name' },
    dueDate: { type: DataTypes.DATEONLY, allowNull: true, field: 'due_date' },
    startedAt: { type: DataTypes.DATE, allowNull: true, field: 'started_at' },
    completedAt: { type: DataTypes.DATE, allowNull: true, field: 'completed_at' },
    status: { type: DataTypes.ENUM('pending', 'in_progress', 'completed', 'overdue', 'cancelled'), allowNull: false, defaultValue: 'pending', field: 'status' },
    progressPercent: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0, field: 'progress_percent' },
    score: { type: DataTypes.INTEGER, allowNull: true, field: 'score' },
    notes: { type: DataTypes.TEXT, allowNull: true, field: 'notes' },
    certificateUrl: { type: DataTypes.STRING(500), allowNull: true, field: 'certificate_url' },
    completedByTrainer: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false, field: 'completed_by_trainer' },
    trainerName: { type: DataTypes.STRING(200), allowNull: true, field: 'trainer_name' },
  },
  { sequelize, tableName: 'training_assignments', paranoid: true, indexes: [{ name: 'training_assignments_plant_assignment_id', unique: true, fields: ['plant_id', 'assignment_id'] }] }
)

module.exports = TrainingAssignment
