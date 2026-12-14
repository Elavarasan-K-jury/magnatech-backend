'use strict'

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    const table = await queryInterface.describeTable('products')
    if (!table.unit) {
      await queryInterface.addColumn('products', 'unit', {
        type: Sequelize.STRING(50),
        allowNull: false,
        defaultValue: 'pcs',
      })
    }
    await queryInterface.sequelize.query(`
      UPDATE products
      SET unit = 'pcs', updated_at = NOW()
      WHERE unit IS NULL OR unit = ''
    `)
  },

  async down(queryInterface) {
    await queryInterface.removeColumn('products', 'unit')
  },
}
