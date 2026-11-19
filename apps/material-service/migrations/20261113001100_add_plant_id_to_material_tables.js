'use strict'

const { addPlantScope, removePlantScope } = require('../../../scripts/migrations/addPlantScope')

const TABLES = [
  'order_registers',
  'customers',
  'suppliers',
  'material_inwards',
  'material_inward_lines',
  'batches',
  'batch_events',
  'delivery_challans',
  'delivery_challan_lines',
  'purchase_orders',
  'purchase_order_lines',
  'purchase_order_terms',
  'purchase_order_term_selections',
  'stock_register',
  'material_issues',
  'material_requirements',
  'rejection_returns',
  'material_returns',
  'material_returned_notes',
  'purchase_inwards',
  'purchase_inward_lines',
  'locations',
  'stock_shortages',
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
