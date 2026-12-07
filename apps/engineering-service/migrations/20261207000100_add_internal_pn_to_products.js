'use strict'

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    const table = await queryInterface.describeTable('products')
    if (!table.internal_pn) {
      await queryInterface.addColumn('products', 'internal_pn', {
        type: Sequelize.STRING(100),
        allowNull: true,
      })
    }

    await queryInterface.sequelize.query(
      `UPDATE "boms"
          SET "product_part_no" = split_part("product_part_no", ' - ', 1)
        WHERE "product_part_no" LIKE '% - %'`
    )
  },

  async down(queryInterface) {
    await queryInterface.removeColumn('products', 'internal_pn')
  },
}
