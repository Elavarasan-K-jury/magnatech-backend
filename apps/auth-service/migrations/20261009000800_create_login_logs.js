'use strict'

// GENERATED FROM MODELS — apps/auth-service/migrations/login_logs
// Source of truth: the model (see script header). Do not edit by hand.
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // Pre-existing database (adopted): table already there → record and stop
    const rows = await queryInterface.sequelize.query(
      "SELECT to_regclass('public.login_logs') AS t",
      { type: 'SELECT' }
    );
    if (rows[0].t) return;

    await queryInterface.createTable('login_logs', {
      id: {
        type: Sequelize.UUID,
        allowNull: false,
        primaryKey: true,
        defaultValue: Sequelize.UUIDV4,
      },
      user_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: "users", key: "id" },
        onDelete: "NO ACTION",
        onUpdate: "CASCADE",
      },
      email: {
        type: Sequelize.STRING(500),
        allowNull: false,
      },
      ip_address: { type: Sequelize.STRING(500) },
      user_agent: { type: Sequelize.TEXT },
      login_method: {
        type: Sequelize.STRING(20),
        allowNull: false,
      },
      success: {
        type: Sequelize.BOOLEAN,
        defaultValue: true,
      },
      logout_at: { type: Sequelize.DATE },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
      },
      deleted_at: { type: Sequelize.DATE }
    });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.dropTable('login_logs');
  },
};
