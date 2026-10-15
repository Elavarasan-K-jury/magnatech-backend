'use strict'

// GENERATED FROM MODELS — apps/quality-service/migrations/non_conformance_reports
// Source of truth: the model (see script header). Do not edit by hand.
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // Pre-existing database (adopted): table already there → record and stop
    const rows = await queryInterface.sequelize.query(
      "SELECT to_regclass('public.non_conformance_reports') AS t",
      { type: 'SELECT' }
    );
    if (rows[0].t) return;

    await queryInterface.createTable('non_conformance_reports', {
      id: {
        type: Sequelize.UUID,
        allowNull: false,
        primaryKey: true,
        defaultValue: Sequelize.UUIDV4,
      },
      nc_number: {
        type: Sequelize.STRING,
        allowNull: false,
      },
      source: {
        type: Sequelize.ENUM("incoming_inspection", "inprocess_inspection", "final_inspection", "customer_complaint"),
        allowNull: false,
      },
      source_reference_id: { type: Sequelize.UUID },
      source_reference_no: { type: Sequelize.STRING(100) },
      part_number: { type: Sequelize.STRING },
      part_name: { type: Sequelize.STRING(500) },
      batch_number: { type: Sequelize.STRING(100) },
      work_order_id: { type: Sequelize.UUID },
      description: {
        type: Sequelize.TEXT,
        allowNull: false,
      },
      severity: {
        type: Sequelize.ENUM("minor", "major", "critical"),
        allowNull: false,
      },
      disposition: {
        type: Sequelize.ENUM("pending", "use_as_is", "rework", "scrap", "return_to_vendor"),
        defaultValue: "pending",
      },
      disposition_approved_by: { type: Sequelize.STRING(500) },
      disposition_date: { type: Sequelize.DATE },
      disposition_remarks: { type: Sequelize.TEXT },
      root_cause: { type: Sequelize.TEXT },
      root_cause_pdf: { type: Sequelize.STRING(500) },
      root_cause_pdf_name: { type: Sequelize.STRING(255) },
      status: {
        type: Sequelize.ENUM("open", "disposition_pending", "capa_pending", "closed"),
        allowNull: false,
        defaultValue: "open",
      },
      raised_by: { type: Sequelize.STRING(500) },
      raised_date: { type: Sequelize.DATEONLY },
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
    await queryInterface.dropTable('non_conformance_reports');
  },
};
