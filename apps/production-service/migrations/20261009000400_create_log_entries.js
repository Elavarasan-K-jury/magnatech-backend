'use strict'

// GENERATED FROM MODELS — apps/production-service/migrations/log_entries
// Source of truth: the model (see script header). Do not edit by hand.
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // Pre-existing database (adopted): table already there → record and stop
    const rows = await queryInterface.sequelize.query(
      "SELECT to_regclass('public.log_entries') AS t",
      { type: 'SELECT' }
    );
    if (rows[0].t) return;

    await queryInterface.createTable('log_entries', {
      id: {
        type: Sequelize.UUID,
        allowNull: false,
        primaryKey: true,
        defaultValue: Sequelize.UUIDV4,
      },
      log_no: {
        type: Sequelize.STRING(100),
        allowNull: false,
      },
      date: { type: Sequelize.DATEONLY },
      end_date: { type: Sequelize.DATEONLY },
      route_card_no: {
        type: Sequelize.STRING(100),
        allowNull: false,
      },
      operation_detail: { type: Sequelize.STRING(500) },
      machine: { type: Sequelize.STRING(200) },
      operator_name: {
        type: Sequelize.STRING(500),
        allowNull: false,
      },
      start_time: { type: Sequelize.STRING(50) },
      end_time: { type: Sequelize.STRING(50) },
      quantity_produced: {
        type: Sequelize.INTEGER,
        defaultValue: 0,
      },
      quantity_rejected: { type: Sequelize.INTEGER },
      rejection_reason: { type: Sequelize.TEXT },
      remarks: { type: Sequelize.TEXT },
      accepted_qty: { type: Sequelize.INTEGER },
      qa_by: { type: Sequelize.STRING(500) },
      qa_at: { type: Sequelize.DATE },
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
    await queryInterface.dropTable('log_entries');
  },
};
