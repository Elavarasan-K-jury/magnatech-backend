'use strict'

// GENERATED FROM MODELS — apps/production-service/migrations/machine_schedules
// Source of truth: the model (see script header). Do not edit by hand.
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // Pre-existing database (adopted): table already there → record and stop
    const rows = await queryInterface.sequelize.query(
      "SELECT to_regclass('public.machine_schedules') AS t",
      { type: 'SELECT' }
    );
    if (rows[0].t) return;

    await queryInterface.createTable('machine_schedules', {
      id: {
        type: Sequelize.UUID,
        allowNull: false,
        primaryKey: true,
        defaultValue: Sequelize.UUIDV4,
      },
      schedule_id: {
        type: Sequelize.STRING(100),
        allowNull: false,
      },
      machine_name: {
        type: Sequelize.STRING(200),
        allowNull: false,
      },
      work_order_batch_number: { type: Sequelize.STRING(100) },
      operation_detail: { type: Sequelize.STRING(500) },
      scheduled_date: { type: Sequelize.DATEONLY },
      shift: { type: Sequelize.STRING(50) },
      setup_time: { type: Sequelize.STRING(50) },
      machine_time: { type: Sequelize.STRING(50) },
      status: {
        type: Sequelize.STRING(50),
        defaultValue: "Scheduled",
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
      },
      updated_at: {
        type: Sequelize.DATE,
        allowNull: false,
      },
      deleted_at: { type: Sequelize.DATE }
    });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.dropTable('machine_schedules');
  },
};
