'use strict'

const { addPlantScope, removePlantScope } = require('../../../scripts/migrations/addPlantScope')

const TABLES = [
  'products',
  'parts',
  'boms',
  'engineering_change_notes',
  'engineering_change_actions',
  'process_details',
  'process_machine_mappings',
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
