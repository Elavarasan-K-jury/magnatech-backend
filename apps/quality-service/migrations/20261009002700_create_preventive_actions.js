'use strict'

// GENERATED FROM MODELS — apps/quality-service/migrations/preventive_actions
// Source of truth: the model (see script header). Do not edit by hand.
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // Pre-existing database (adopted): table already there → record and stop
    const rows = await queryInterface.sequelize.query(
      "SELECT to_regclass('public.preventive_actions') AS t",
      { type: 'SELECT' }
    );
    if (rows[0].t) return;

    await queryInterface.createTable('preventive_actions', {
      id: {
        type: Sequelize.UUID,
        allowNull: false,
        primaryKey: true,
        defaultValue: Sequelize.UUIDV4,
      },
      ncr_id: {
        type: Sequelize.UUID,
        references: { model: "non_conformance_reports", key: "id" },
        onDelete: "SET NULL",
        onUpdate: "CASCADE",
      },
      complaint_id: {
        type: Sequelize.UUID,
        references: { model: "customer_complaints", key: "id" },
        onDelete: "SET NULL",
        onUpdate: "CASCADE",
      },
      team_member: { type: Sequelize.STRING(500) },
      what_to_change: { type: Sequelize.TEXT },
      target_date: { type: Sequelize.DATEONLY },
      remarks: { type: Sequelize.TEXT },
      status: {
        type: Sequelize.ENUM("pending", "done"),
        allowNull: false,
        defaultValue: "pending",
      },
      done_date: { type: Sequelize.DATEONLY },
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
    await queryInterface.dropTable('preventive_actions');
  },
};
