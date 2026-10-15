'use strict'

// GENERATED FROM MODELS — apps/quality-service/migrations/customer_complaints
// Source of truth: the model (see script header). Do not edit by hand.
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // Pre-existing database (adopted): table already there → record and stop
    const rows = await queryInterface.sequelize.query(
      "SELECT to_regclass('public.customer_complaints') AS t",
      { type: 'SELECT' }
    );
    if (rows[0].t) return;

    await queryInterface.createTable('customer_complaints', {
      id: {
        type: Sequelize.UUID,
        allowNull: false,
        primaryKey: true,
        defaultValue: Sequelize.UUIDV4,
      },
      complaint_number: {
        type: Sequelize.STRING,
        allowNull: false,
      },
      customer_id: {
        type: Sequelize.UUID,
        allowNull: false,
      },
      customer_name: { type: Sequelize.STRING(500) },
      sale_invoice_id: { type: Sequelize.UUID },
      work_order_id: { type: Sequelize.UUID },
      batch_number: { type: Sequelize.STRING },
      part_number: {
        type: Sequelize.STRING,
        allowNull: false,
      },
      part_name: { type: Sequelize.STRING(500) },
      complaint_date: {
        type: Sequelize.DATEONLY,
        allowNull: false,
      },
      complaint_mode: {
        type: Sequelize.ENUM("email", "call", "portal", "other"),
        allowNull: false,
      },
      description: {
        type: Sequelize.TEXT,
        allowNull: false,
      },
      severity: {
        type: Sequelize.ENUM("minor", "major", "critical"),
        allowNull: false,
      },
      rma_required: {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: false,
      },
      rma_number: { type: Sequelize.STRING(100) },
      status: {
        type: Sequelize.ENUM("open", "under_investigation", "ncr_raised", "resolved", "closed"),
        allowNull: false,
        defaultValue: "open",
      },
      approved_remarks: { type: Sequelize.TEXT },
      approved_by: { type: Sequelize.STRING(500) },
      approved_date: { type: Sequelize.DATEONLY },
      ncr_id: {
        type: Sequelize.UUID,
        references: { model: "non_conformance_reports", key: "id" },
        onDelete: "SET NULL",
        onUpdate: "CASCADE",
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
    await queryInterface.dropTable('customer_complaints');
  },
};
