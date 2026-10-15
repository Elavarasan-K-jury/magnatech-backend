'use strict'

// GENERATED FROM MODELS — apps/quality-service/migrations/fai_material_processes
// Source of truth: the model (see script header). Do not edit by hand.
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // Pre-existing database (adopted): table already there → record and stop
    const rows = await queryInterface.sequelize.query(
      "SELECT to_regclass('public.fai_material_processes') AS t",
      { type: 'SELECT' }
    );
    if (rows[0].t) return;

    await queryInterface.createTable('fai_material_processes', {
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
      line_no: { type: Sequelize.INTEGER },
      material_process_name: { type: Sequelize.STRING(500) },
      spec_rev_number: { type: Sequelize.STRING(255) },
      supplier_name: { type: Sequelize.STRING(500) },
      supplier_code: { type: Sequelize.STRING(255) },
      cert_of_conformance_no: { type: Sequelize.STRING(255) },
      functional_test_req: {
        type: Sequelize.BOOLEAN,
        defaultValue: false,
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
    await queryInterface.dropTable('fai_material_processes');
  },
};
