'use strict'

// GENERATED FROM MODELS — apps/quality-service/migrations/dimension_reports
// Source of truth: the model (see script header). Do not edit by hand.
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // Pre-existing database (adopted): table already there → record and stop
    const rows = await queryInterface.sequelize.query(
      "SELECT to_regclass('public.dimension_reports') AS t",
      { type: 'SELECT' }
    );
    if (rows[0].t) return;

    await queryInterface.createTable('dimension_reports', {
      id: {
        type: Sequelize.UUID,
        allowNull: false,
        primaryKey: true,
        defaultValue: Sequelize.UUIDV4,
      },
      report_no: {
        type: Sequelize.STRING,
        allowNull: false,
      },
      date: { type: Sequelize.DATEONLY },
      part_number: {
        type: Sequelize.STRING,
        allowNull: false,
      },
      linked_inspection_type: {
        type: Sequelize.STRING,
        allowNull: false,
      },
      linked_inspection_no: { type: Sequelize.STRING },
      measured_by: { type: Sequelize.STRING },
      overall_result: {
        type: Sequelize.STRING,
        allowNull: false,
      },
      remarks: { type: Sequelize.STRING },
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
    await queryInterface.dropTable('dimension_reports');
  },
};
