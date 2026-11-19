'use strict'

const { addPlantScope, removePlantScope } = require('../../../scripts/migrations/addPlantScope')

const TABLES = [
  'training_categories',
  'training_items',
  'training_plans',
  'training_plan_items',
  'training_assignments',
  'training_records',
  'external_trainings',
  'skill_matrices',
  'competencies',
]

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await addPlantScope(queryInterface, Sequelize, TABLES)
  },

  async down(queryInterface) {
    await removePlantScope(queryInterface, TABLES)
  },
}
