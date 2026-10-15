'use strict'

// GENERATED FROM MODELS — apps/quality-service/migrations/eight_d_reports
// Source of truth: the model (see script header). Do not edit by hand.
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // Pre-existing database (adopted): table already there → record and stop
    const rows = await queryInterface.sequelize.query(
      "SELECT to_regclass('public.eight_d_reports') AS t",
      { type: 'SELECT' }
    );
    if (rows[0].t) return;

    await queryInterface.createTable('eight_d_reports', {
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
      product_id: { type: Sequelize.UUID },
      product_number: { type: Sequelize.STRING },
      product_name: { type: Sequelize.STRING(500) },
      customer_name: { type: Sequelize.STRING(500) },
      customer_po_number: { type: Sequelize.STRING(100) },
      date_of_complaint: { type: Sequelize.DATEONLY },
      target_closure_date: { type: Sequelize.DATEONLY },
      quantity_affected: { type: Sequelize.INTEGER },
      defect_description: { type: Sequelize.TEXT },
      defect_category: { type: Sequelize.ENUM("dimensional", "visual", "functional") },
      problem_where: { type: Sequelize.TEXT },
      problem_when: { type: Sequelize.DATEONLY },
      ica_verified_by: { type: Sequelize.STRING(500) },
      ica_verified_date: { type: Sequelize.DATEONLY },
      ica_effective: {
        type: Sequelize.BOOLEAN,
        defaultValue: false,
      },
      occurrence_root_cause: { type: Sequelize.TEXT },
      escape_root_cause: { type: Sequelize.TEXT },
      action_implemented: {
        type: Sequelize.BOOLEAN,
        defaultValue: false,
      },
      action_implemented_date: { type: Sequelize.DATEONLY },
      effectiveness_verified: {
        type: Sequelize.BOOLEAN,
        defaultValue: false,
      },
      effectiveness_verified_date: { type: Sequelize.DATEONLY },
      control_plan_updated: {
        type: Sequelize.BOOLEAN,
        defaultValue: false,
      },
      control_plan_rev_no: { type: Sequelize.STRING(100) },
      pfmea_updated: {
        type: Sequelize.BOOLEAN,
        defaultValue: false,
      },
      pfmea_rev_no: { type: Sequelize.STRING(100) },
      verified_by_sqe: { type: Sequelize.STRING(500) },
      sqe_verified_date: { type: Sequelize.DATEONLY },
      documents_updated: { type: Sequelize.ARRAY(Sequelize.TEXT) },
      all_sections_completed: {
        type: Sequelize.BOOLEAN,
        defaultValue: false,
      },
      approved_by: { type: Sequelize.STRING(500) },
      date_of_closure: { type: Sequelize.DATEONLY },
      status: {
        type: Sequelize.ENUM("draft", "in_progress", "pending_verification", "closed"),
        allowNull: false,
        defaultValue: "draft",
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

    await queryInterface.addIndex('eight_d_reports', ["report_no"], { name: "eight_d_reports_report_no", unique: true });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.dropTable('eight_d_reports');
  },
};
