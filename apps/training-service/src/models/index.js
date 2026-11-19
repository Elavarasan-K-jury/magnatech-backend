const sequelize = require('../config/database')
const { registerPlantScopeHooks } = require('@aerospace/shared-utils')
const TrainingCategory = require('./TrainingCategory')
const TrainingItem = require('./TrainingItem')
const TrainingPlan = require('./TrainingPlan')
const TrainingPlanItem = require('./TrainingPlanItem')
const TrainingAssignment = require('./TrainingAssignment')
const TrainingRecord = require('./TrainingRecord')
const ExternalTraining = require('./ExternalTraining')
const SkillMatrix = require('./SkillMatrix')
const Competency = require('./Competency')

registerPlantScopeHooks(sequelize)

module.exports = {
  TrainingCategory, TrainingItem, TrainingPlan, TrainingPlanItem,
  TrainingAssignment, TrainingRecord, ExternalTraining,
  SkillMatrix, Competency,
  sequelize,
}
module.exports.default = sequelize

TrainingCategory.hasMany(TrainingItem, { foreignKey: 'categoryId', as: 'items' })
TrainingItem.belongsTo(TrainingCategory, { foreignKey: 'categoryId', as: 'category' })

TrainingCategory.hasMany(TrainingPlan, { foreignKey: 'categoryId', as: 'plans' })
TrainingPlan.belongsTo(TrainingCategory, { foreignKey: 'categoryId', as: 'category' })

TrainingPlan.hasMany(TrainingPlanItem, { foreignKey: 'planId', as: 'planItems' })
TrainingPlanItem.belongsTo(TrainingPlan, { foreignKey: 'planId', as: 'plan' })

TrainingItem.hasMany(TrainingPlanItem, { foreignKey: 'trainingItemId', as: 'planItems' })
TrainingPlanItem.belongsTo(TrainingItem, { foreignKey: 'trainingItemId', as: 'trainingItem' })

TrainingPlan.hasMany(TrainingAssignment, { foreignKey: 'trainingPlanId', as: 'assignments' })
TrainingAssignment.belongsTo(TrainingPlan, { foreignKey: 'trainingPlanId', as: 'trainingPlan' })

TrainingItem.hasMany(TrainingAssignment, { foreignKey: 'trainingItemId', as: 'assignments' })
TrainingAssignment.belongsTo(TrainingItem, { foreignKey: 'trainingItemId', as: 'trainingItem' })

TrainingAssignment.hasMany(TrainingRecord, { foreignKey: 'assignmentId', as: 'records' })
TrainingRecord.belongsTo(TrainingAssignment, { foreignKey: 'assignmentId', as: 'assignment' })

TrainingItem.hasMany(TrainingRecord, { foreignKey: 'trainingItemId', as: 'records' })
TrainingRecord.belongsTo(TrainingItem, { foreignKey: 'trainingItemId', as: 'trainingItem' })
