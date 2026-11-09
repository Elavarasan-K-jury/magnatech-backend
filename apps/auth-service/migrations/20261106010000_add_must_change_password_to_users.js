'use strict'

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    const columns = await queryInterface.describeTable('users')
    if (columns.must_change_password) return

    await queryInterface.addColumn('users', 'must_change_password', {
      type: Sequelize.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    })
  },

  async down(queryInterface) {
    const columns = await queryInterface.describeTable('users')
    if (!columns.must_change_password) return

    await queryInterface.removeColumn('users', 'must_change_password')
  },
}
