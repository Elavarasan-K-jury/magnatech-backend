'use strict'

// GENERATED FROM MODELS — apps/training-service/migrations/skill_matrices
// Source of truth: the model (see script header). Do not edit by hand.
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // Pre-existing database (adopted): table already there → record and stop
    const rows = await queryInterface.sequelize.query(
      "SELECT to_regclass('public.skill_matrices') AS t",
      { type: 'SELECT' }
    );
    if (rows[0].t) return;

    await queryInterface.createTable('skill_matrices', {
      id: {
        type: Sequelize.UUID,
        allowNull: false,
        primaryKey: true,
        defaultValue: Sequelize.UUIDV4,
      },
      employee_id: {
        type: Sequelize.UUID,
        allowNull: false,
      },
      employee_code: { type: Sequelize.STRING(100) },
      employee_name: {
        type: Sequelize.STRING(200),
        allowNull: false,
      },
      department: { type: Sequelize.STRING(200) },
      level: { type: Sequelize.STRING(100) },
      role: { type: Sequelize.STRING(100) },
      data: {
        type: Sequelize.JSONB,
        allowNull: false,
        defaultValue: {},
      },
      remarks: { type: Sequelize.TEXT },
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
    await queryInterface.dropTable('skill_matrices');
  },
};
