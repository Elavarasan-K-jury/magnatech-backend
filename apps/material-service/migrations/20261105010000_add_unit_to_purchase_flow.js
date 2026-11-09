'use strict'

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.sequelize.query(
      'ALTER TABLE "purchase_order_lines" ALTER COLUMN "quantity" TYPE DECIMAL(15,4) USING "quantity"::numeric(15,4)'
    )
    const poColumns = await queryInterface.describeTable('purchase_order_lines')
    if (!poColumns.unit) {
      await queryInterface.addColumn('purchase_order_lines', 'unit', {
        type: Sequelize.STRING(50),
        allowNull: true,
      })
    }
    const inwardColumns = await queryInterface.describeTable('purchase_inward_lines')
    if (!inwardColumns.unit) {
      await queryInterface.addColumn('purchase_inward_lines', 'unit', {
        type: Sequelize.STRING(50),
        allowNull: true,
      })
    }
  },

  async down(queryInterface) {
    const inwardColumns = await queryInterface.describeTable('purchase_inward_lines')
    if (inwardColumns.unit) await queryInterface.removeColumn('purchase_inward_lines', 'unit')
    const poColumns = await queryInterface.describeTable('purchase_order_lines')
    if (poColumns.unit) await queryInterface.removeColumn('purchase_order_lines', 'unit')
    await queryInterface.sequelize.query(
      'ALTER TABLE "purchase_order_lines" ALTER COLUMN "quantity" TYPE INTEGER USING ROUND("quantity")::integer'
    )
  },
}
