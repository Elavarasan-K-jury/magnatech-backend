'use strict'

// GENERATED FROM MODELS — apps/quality-service/migrations/capa_records
// Source of truth: the model (see script header). Do not edit by hand.
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // Pre-existing database (adopted): table already there → record and stop
    const rows = await queryInterface.sequelize.query(
      "SELECT to_regclass('public.capa_records') AS t",
      { type: 'SELECT' }
    );
    if (rows[0].t) return;

    await queryInterface.createTable('capa_records', {
      id: {
        type: Sequelize.UUID,
        allowNull: false,
        primaryKey: true,
        defaultValue: Sequelize.UUIDV4,
      },
      ncr_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: "non_conformance_reports", key: "id" },
        onDelete: "CASCADE",
        onUpdate: "CASCADE",
      },
      corrective_action: { type: Sequelize.TEXT },
      preventive_action: { type: Sequelize.TEXT },
      owner: { type: Sequelize.STRING(500) },
      due_date: { type: Sequelize.DATEONLY },
      status: {
        type: Sequelize.ENUM("open", "in_progress", "verified", "closed"),
        allowNull: false,
        defaultValue: "open",
      },
      effectiveness_verified_by: { type: Sequelize.STRING(500) },
      effectiveness_verified_date: { type: Sequelize.DATE },
      effectiveness_remarks: { type: Sequelize.TEXT },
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
    await queryInterface.dropTable('capa_records');
  },
};
