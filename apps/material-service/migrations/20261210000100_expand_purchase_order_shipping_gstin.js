'use strict'

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    const rows = await queryInterface.sequelize.query(
      "SELECT to_regclass('public.outsourcing_orders') AS outsourcing_orders",
      { type: 'SELECT' }
    )

    await queryInterface.changeColumn('purchase_orders', 'shipping_gstin', {
      type: Sequelize.STRING(50),
      allowNull: true,
    })

    if (rows[0].outsourcing_orders) {
      await queryInterface.changeColumn('outsourcing_orders', 'shipping_gstin', {
        type: Sequelize.STRING(50),
        allowNull: true,
      })
    }
  },

  async down(queryInterface, Sequelize) {
    const rows = await queryInterface.sequelize.query(
      "SELECT to_regclass('public.outsourcing_orders') AS outsourcing_orders",
      { type: 'SELECT' }
    )

    await queryInterface.changeColumn('purchase_orders', 'shipping_gstin', {
      type: Sequelize.STRING(20),
      allowNull: true,
    })

    if (rows[0].outsourcing_orders) {
      await queryInterface.changeColumn('outsourcing_orders', 'shipping_gstin', {
        type: Sequelize.STRING(20),
        allowNull: true,
      })
    }
  },
}
