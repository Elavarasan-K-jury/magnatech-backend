'use strict'

// GENERATED FROM MODELS — apps/quality-service/migrations/ncrs
// Source of truth: the model (see script header). Do not edit by hand.
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // Pre-existing database (adopted): table already there → record and stop
    const rows = await queryInterface.sequelize.query(
      "SELECT to_regclass('public.ncrs') AS t",
      { type: 'SELECT' }
    );
    if (rows[0].t) return;

    await queryInterface.createTable('ncrs', {
      id: {
        type: Sequelize.UUID,
        allowNull: false,
        primaryKey: true,
        defaultValue: Sequelize.UUIDV4,
      },
      ncr_no: {
        type: Sequelize.STRING,
        allowNull: false,
      },
      source: {
        type: Sequelize.ENUM("Incoming", "In-process", "Final", "Customer"),
        allowNull: false,
      },
      linked_ref_type: { type: Sequelize.STRING(50) },
      linked_ref_id: { type: Sequelize.UUID },
      linked_ref_no: { type: Sequelize.STRING(100) },
      part_number: { type: Sequelize.STRING },
      part_name: { type: Sequelize.STRING(200) },
      description: {
        type: Sequelize.TEXT,
        allowNull: false,
      },
      severity: {
        type: Sequelize.ENUM("Minor", "Major", "Critical"),
        allowNull: false,
      },
      status: {
        type: Sequelize.ENUM("Open", "Disposition", "RCA", "CAPA", "Verification", "Closed", "Cancelled"),
        allowNull: false,
        defaultValue: "Open",
      },
      reported_by: { type: Sequelize.STRING },
      reported_date: { type: Sequelize.DATEONLY },
      disposition: { type: Sequelize.ENUM("UseAsIs", "Rework", "Scrap", "ReturnToVendor") },
      disposition_notes: { type: Sequelize.TEXT },
      disposition_by: { type: Sequelize.STRING },
      disposition_date: { type: Sequelize.DATE },
      rca: { type: Sequelize.TEXT },
      rca_by: { type: Sequelize.STRING },
      rca_date: { type: Sequelize.DATE },
      corrective_action: { type: Sequelize.TEXT },
      preventive_action: { type: Sequelize.TEXT },
      capa_owner: { type: Sequelize.STRING },
      capa_due_date: { type: Sequelize.DATEONLY },
      capa_status: {
        type: Sequelize.ENUM("Open", "InProgress", "Verified", "Closed"),
        defaultValue: "Open",
      },
      effectiveness_notes: { type: Sequelize.TEXT },
      verified_by: { type: Sequelize.STRING },
      verified_date: { type: Sequelize.DATE },
      closed_by: { type: Sequelize.STRING },
      closed_date: { type: Sequelize.DATE },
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
    await queryInterface.dropTable('ncrs');
  },
};
