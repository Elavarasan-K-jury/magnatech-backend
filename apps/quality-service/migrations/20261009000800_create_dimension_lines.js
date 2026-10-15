'use strict'

// GENERATED FROM MODELS — apps/quality-service/migrations/dimension_lines
// Source of truth: the model (see script header). Do not edit by hand.
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // Pre-existing database (adopted): table already there → record and stop
    const rows = await queryInterface.sequelize.query(
      "SELECT to_regclass('public.dimension_lines') AS t",
      { type: 'SELECT' }
    );
    if (rows[0].t) return;

    await queryInterface.createTable('dimension_lines', {
      id: {
        type: Sequelize.UUID,
        allowNull: false,
        primaryKey: true,
        defaultValue: Sequelize.UUIDV4,
      },
      dimension_report_id: {
        type: Sequelize.STRING,
        allowNull: false,
      },
      feature_name: {
        type: Sequelize.STRING,
        allowNull: false,
      },
      nominal_value: { type: Sequelize.STRING },
      tolerance: { type: Sequelize.STRING },
      actual_value: { type: Sequelize.STRING },
      instrument_used: { type: Sequelize.STRING },
      result: {
        type: Sequelize.STRING,
        allowNull: false,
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
    await queryInterface.dropTable('dimension_lines');
  },
};
