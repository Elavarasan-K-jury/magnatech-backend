'use strict'

const { addPlantScope, removePlantScope } = require('../../../scripts/migrations/addPlantScope')

const TABLES = [
  'quality_plans',
  'quality_plan_lines',
  'incoming_inspections',
  'inprocess_inspections',
  'final_inspections',
  'inspection_readings',
  'fai_reports',
  'fai_index_parts',
  'fai_material_processes',
  'fai_lines',
  'dimension_reports',
  'dimension_lines',
  'instruments',
  'calibration_plans',
  'calibration_history',
  'ncrs',
  'non_conformance_reports',
  'capa_records',
  'customer_complaints',
  'preventive_actions',
  'eight_d_reports',
  'eight_d_team_members',
  'eight_d_ica_actions',
  'eight_d_why_rows',
  'eight_d_corrective_actions',
  'eight_d_similar_processes',
  'fg_credits',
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
