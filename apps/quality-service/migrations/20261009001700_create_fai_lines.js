'use strict'

// GENERATED FROM MODELS — apps/quality-service/migrations/fai_lines
// Source of truth: the model (see script header). Do not edit by hand.
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // Pre-existing database (adopted): table already there → record and stop
    const rows = await queryInterface.sequelize.query(
      "SELECT to_regclass('public.fai_lines') AS t",
      { type: 'SELECT' }
    );
    if (rows[0].t) return;

    await queryInterface.createTable('fai_lines', {
      id: {
        type: Sequelize.UUID,
        allowNull: false,
        primaryKey: true,
        defaultValue: Sequelize.UUIDV4,
      },
      fai_report_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: "fai_reports", key: "id" },
        onDelete: "CASCADE",
        onUpdate: "CASCADE",
      },
      char_no: { type: Sequelize.INTEGER },
      reference_location: { type: Sequelize.STRING(500) },
      characteristic_designator: { type: Sequelize.STRING(255) },
      engineering_requirement: { type: Sequelize.TEXT },
      upper_tol: { type: Sequelize.STRING(100) },
      lower_tol: { type: Sequelize.STRING(100) },
      actual_data: { type: Sequelize.TEXT },
      result: { type: Sequelize.STRING(100) },
      inspection_method: { type: Sequelize.STRING(500) },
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
    await queryInterface.dropTable('fai_lines');
  },
};
