'use strict'

// GENERATED FROM MODELS — apps/quality-service/migrations/eight_d_team_members
// Source of truth: the model (see script header). Do not edit by hand.
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // Pre-existing database (adopted): table already there → record and stop
    const rows = await queryInterface.sequelize.query(
      "SELECT to_regclass('public.eight_d_team_members') AS t",
      { type: 'SELECT' }
    );
    if (rows[0].t) return;

    await queryInterface.createTable('eight_d_team_members', {
      id: {
        type: Sequelize.UUID,
        allowNull: false,
        primaryKey: true,
        defaultValue: Sequelize.UUIDV4,
      },
      report_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: "eight_d_reports", key: "id" },
        onDelete: "CASCADE",
        onUpdate: "CASCADE",
      },
      employee_id: { type: Sequelize.UUID },
      employee_name: { type: Sequelize.STRING(500) },
      role: { type: Sequelize.STRING(255) },
      department: { type: Sequelize.STRING(255) },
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
    await queryInterface.dropTable('eight_d_team_members');
  },
};
