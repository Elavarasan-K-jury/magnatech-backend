'use strict'

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    const table = await queryInterface.describeTable('fai_lines')
    if (!table.serial_number) {
      await queryInterface.addColumn('fai_lines', 'serial_number', {
        type: Sequelize.STRING(255),
        allowNull: true,
      })
    }
    await queryInterface.sequelize.query(
      "UPDATE fai_lines SET serial_number = char_no WHERE serial_number IS NULL AND char_no IS NOT NULL AND char_no !~ '^[0-9]+$'"
    )
  },

  async down(queryInterface) {
    const table = await queryInterface.describeTable('fai_lines')
    if (table.serial_number) {
      await queryInterface.removeColumn('fai_lines', 'serial_number')
    }
  },
}
