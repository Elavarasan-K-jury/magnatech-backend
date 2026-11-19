'use strict'

const { addPlantScope, removePlantScope } = require('../../../scripts/migrations/addPlantScope')

const TABLES = [
  'machine_details',
  'planned_maintenances',
  'maintenance_details',
  'spares_management',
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
