'use strict'

// GENERATED FROM MODELS — apps/quality-service/migrations/fai_index_parts
// Source of truth: the model (see script header). Do not edit by hand.
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // Pre-existing database (adopted): table already there → record and stop
    const rows = await queryInterface.sequelize.query(
      "SELECT to_regclass('public.fai_index_parts') AS t",
      { type: 'SELECT' }
    );
    if (rows[0].t) return;

    await queryInterface.createTable('fai_index_parts', {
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
      index_no: { type: Sequelize.INTEGER },
      part_number: { type: Sequelize.STRING },
      part_name: { type: Sequelize.STRING(500) },
      serial_number: { type: Sequelize.STRING(255) },
      fair_identifier: { type: Sequelize.STRING(255) },
      comments: { type: Sequelize.TEXT },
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
    await queryInterface.dropTable('fai_index_parts');
  },
};
