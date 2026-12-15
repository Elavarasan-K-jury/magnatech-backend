'use strict'

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    const rows = await queryInterface.sequelize.query(
      "SELECT to_regclass('public.activity_logs') AS t",
      { type: 'SELECT' }
    )
    if (rows[0].t) return

    await queryInterface.createTable('activity_logs', {
      id: {
        type: Sequelize.UUID,
        allowNull: false,
        primaryKey: true,
        defaultValue: Sequelize.UUIDV4,
      },
      user_id: {
        type: Sequelize.UUID,
        allowNull: true,
        references: { model: 'users', key: 'id' },
        onDelete: 'SET NULL',
        onUpdate: 'CASCADE',
      },
      role_slug: { type: Sequelize.STRING(100), allowNull: true },
      department_id: { type: Sequelize.UUID, allowNull: true },
      plant_id: { type: Sequelize.UUID, allowNull: true },
      service: { type: Sequelize.STRING(50), allowNull: false },
      module: { type: Sequelize.STRING(100), allowNull: false },
      action: { type: Sequelize.STRING(40), allowNull: false },
      method: { type: Sequelize.STRING(10), allowNull: false },
      path: { type: Sequelize.TEXT, allowNull: false },
      status_code: { type: Sequelize.INTEGER, allowNull: true },
      success: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: true },
      duration_ms: { type: Sequelize.INTEGER, allowNull: true },
      ip_address: { type: Sequelize.STRING(500), allowNull: true },
      user_agent: { type: Sequelize.TEXT, allowNull: true },
      session_id: { type: Sequelize.UUID, allowNull: true },
      request_id: { type: Sequelize.UUID, allowNull: true },
      details: { type: Sequelize.JSONB, allowNull: true },
      occurred_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
      },
    })

    await queryInterface.addIndex('activity_logs', ['occurred_at'], { name: 'activity_logs_occurred_at' })
    await queryInterface.addIndex('activity_logs', ['user_id', 'occurred_at'], { name: 'activity_logs_user_occurred_at' })
    await queryInterface.addIndex('activity_logs', ['module', 'occurred_at'], { name: 'activity_logs_module_occurred_at' })
    await queryInterface.addIndex('activity_logs', ['action', 'occurred_at'], { name: 'activity_logs_action_occurred_at' })
    await queryInterface.addIndex('activity_logs', ['success', 'occurred_at'], { name: 'activity_logs_success_occurred_at' })
  },

  async down(queryInterface) {
    await queryInterface.dropTable('activity_logs')
  },
}
