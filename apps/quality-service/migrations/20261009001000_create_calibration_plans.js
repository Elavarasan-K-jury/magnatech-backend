'use strict'

// GENERATED FROM MODELS — apps/quality-service/migrations/calibration_plans
// Source of truth: the model (see script header). Do not edit by hand.
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // Pre-existing database (adopted): table already there → record and stop
    const rows = await queryInterface.sequelize.query(
      "SELECT to_regclass('public.calibration_plans') AS t",
      { type: 'SELECT' }
    );
    if (rows[0].t) return;

    await queryInterface.createTable('calibration_plans', {
      id: {
        type: Sequelize.UUID,
        allowNull: false,
        primaryKey: true,
        defaultValue: Sequelize.UUIDV4,
      },
      calibration_id: {
        type: Sequelize.STRING,
        allowNull: false,
      },
      instrument_id: {
        type: Sequelize.STRING,
        allowNull: false,
      },
      instrument_name: {
        type: Sequelize.STRING,
        allowNull: false,
      },
      agency: { type: Sequelize.STRING(500) },
      frequency: {
        type: Sequelize.STRING,
        allowNull: false,
      },
      last_calibration_date: { type: Sequelize.DATEONLY },
      next_due_date: { type: Sequelize.DATEONLY },
      cert_no: { type: Sequelize.STRING(500) },
      certificate_url: { type: Sequelize.STRING(500) },
      certificate_file_name: { type: Sequelize.STRING(500) },
      last_calibrated_by: { type: Sequelize.STRING(500) },
      status: {
        type: Sequelize.STRING,
        allowNull: false,
      },
      remarks: { type: Sequelize.STRING(500) },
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
    await queryInterface.dropTable('calibration_plans');
  },
};
