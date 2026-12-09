'use strict'

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn('customer_order_lines', 'attachments', {
      type: Sequelize.JSONB,
      allowNull: true,
      defaultValue: [],
    })
  },

  async down(queryInterface) {
    await queryInterface.removeColumn('customer_order_lines', 'attachments')
  },
}
