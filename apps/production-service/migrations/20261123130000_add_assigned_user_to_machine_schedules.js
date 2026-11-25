'use strict'

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    const columns = await queryInterface.describeTable('machine_schedules')

    if (!columns.assigned_user_id) {
      await queryInterface.addColumn('machine_schedules', 'assigned_user_id', {
        type: Sequelize.UUID,
        allowNull: true,
      })
    }

    if (!columns.assigned_user_name) {
      await queryInterface.addColumn('machine_schedules', 'assigned_user_name', {
        type: Sequelize.STRING(500),
        allowNull: true,
      })
    }
  },

  async down(queryInterface) {
    const columns = await queryInterface.describeTable('machine_schedules')

    if (columns.assigned_user_name) {
      await queryInterface.removeColumn('machine_schedules', 'assigned_user_name')
    }

    if (columns.assigned_user_id) {
      await queryInterface.removeColumn('machine_schedules', 'assigned_user_id')
    }
  },
}
