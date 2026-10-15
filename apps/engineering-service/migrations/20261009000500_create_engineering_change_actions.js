'use strict'

// GENERATED FROM MODELS — apps/engineering-service/migrations/engineering_change_actions
// Source of truth: the model (see script header). Do not edit by hand.
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // Pre-existing database (adopted): table already there → record and stop
    const rows = await queryInterface.sequelize.query(
      "SELECT to_regclass('public.engineering_change_actions') AS t",
      { type: 'SELECT' }
    );
    if (rows[0].t) return;

    await queryInterface.createTable('engineering_change_actions', {
      id: {
        type: Sequelize.UUID,
        allowNull: false,
        primaryKey: true,
        defaultValue: Sequelize.UUIDV4,
      },
      ecn_id: {
        type: Sequelize.STRING(100),
        allowNull: false,
      },
      action: {
        type: Sequelize.TEXT,
        allowNull: false,
      },
      employee_id: {
        type: Sequelize.STRING(100),
        allowNull: false,
      },
      employee_name: { type: Sequelize.STRING(500) },
      employee_department: { type: Sequelize.STRING(500) },
      employee_role: { type: Sequelize.STRING(500) },
      target_date: { type: Sequelize.DATEONLY },
      sequence_no: {
        type: Sequelize.INTEGER,
        defaultValue: 0,
      },
      status: {
        type: Sequelize.STRING(50),
        defaultValue: "Pending",
      },
      completed_at: { type: Sequelize.DATE },
      completed_by: { type: Sequelize.STRING(500) },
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
    await queryInterface.dropTable('engineering_change_actions');
  },
};
