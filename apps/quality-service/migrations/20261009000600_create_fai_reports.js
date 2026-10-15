'use strict'

// GENERATED FROM MODELS — apps/quality-service/migrations/fai_reports
// Source of truth: the model (see script header). Do not edit by hand.
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // Pre-existing database (adopted): table already there → record and stop
    const rows = await queryInterface.sequelize.query(
      "SELECT to_regclass('public.fai_reports') AS t",
      { type: 'SELECT' }
    );
    if (rows[0].t) return;

    await queryInterface.createTable('fai_reports', {
      id: {
        type: Sequelize.UUID,
        allowNull: false,
        primaryKey: true,
        defaultValue: Sequelize.UUIDV4,
      },
      fai_no: {
        type: Sequelize.STRING,
        allowNull: false,
      },
      status: {
        type: Sequelize.ENUM("draft", "step1_complete", "step2_complete", "step3_complete", "submitted", "approved"),
        allowNull: false,
        defaultValue: "draft",
      },
      product_number: { type: Sequelize.STRING },
      product_name: { type: Sequelize.STRING(500) },
      serial_number: { type: Sequelize.STRING(255) },
      fair_identifier: { type: Sequelize.STRING(255) },
      product_revision: { type: Sequelize.STRING(100) },
      drawing_number: { type: Sequelize.STRING(255) },
      drawing_rev: { type: Sequelize.STRING(100) },
      cross_ref_eco: { type: Sequelize.STRING(255) },
      manufacturing_org: { type: Sequelize.STRING(500) },
      po_number: { type: Sequelize.STRING(255) },
      detail_assy_fai: { type: Sequelize.ENUM("detail", "assy") },
      material_type: { type: Sequelize.STRING(255) },
      customer_name: { type: Sequelize.STRING(500) },
      reason_for_fai: { type: Sequelize.TEXT },
      program_project: { type: Sequelize.TEXT },
      prepared_by_name: { type: Sequelize.STRING(500) },
      prepared_by_date: { type: Sequelize.DATEONLY },
      reviewed_by_name: { type: Sequelize.STRING(500) },
      reviewed_by_date: { type: Sequelize.DATEONLY },
      customer_approved_name: { type: Sequelize.STRING(500) },
      customer_approved_date: { type: Sequelize.DATEONLY },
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

    await queryInterface.addIndex('fai_reports', ["fai_no"], { name: "fai_reports_fai_no", unique: true });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.dropTable('fai_reports');
  },
};
