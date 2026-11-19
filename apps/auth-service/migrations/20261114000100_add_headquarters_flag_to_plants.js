'use strict'

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    const table = await queryInterface.describeTable('plants')
    if (!table.is_headquarters) {
      await queryInterface.addColumn('plants', 'is_headquarters', {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: false,
      })
    }

    await queryInterface.sequelize.query(
      `UPDATE plants SET is_headquarters = true WHERE code = 'MAIN' AND deleted_at IS NULL`
    )

    await queryInterface.sequelize.query(
      `CREATE UNIQUE INDEX IF NOT EXISTS plants_single_headquarters
       ON plants (is_headquarters)
       WHERE is_headquarters = true AND deleted_at IS NULL`
    )
  },

  async down(queryInterface) {
    await queryInterface.sequelize.query('DROP INDEX IF EXISTS plants_single_headquarters')
    const table = await queryInterface.describeTable('plants')
    if (table.is_headquarters) await queryInterface.removeColumn('plants', 'is_headquarters')
  },
}
