'use strict'

const { addPlantScope, removePlantScope } = require('../../../scripts/migrations/addPlantScope')

const TABLES = [
  'sales_customers',
  'quotations',
  'quotation_lines',
  'customer_orders',
  'customer_order_lines',
  'work_orders',
  'sale_invoices',
  'sale_invoice_lines',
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
