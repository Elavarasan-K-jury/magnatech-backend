'use strict'

// GENERATED FROM MODELS — apps/auth-service/migrations/auth_sessions
// Source of truth: the model (see script header). Do not edit by hand.
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // Pre-existing database (adopted): table already there → record and stop
    const rows = await queryInterface.sequelize.query(
      "SELECT to_regclass('public.auth_sessions') AS t",
      { type: 'SELECT' }
    );
    if (rows[0].t) return;

    await queryInterface.createTable('auth_sessions', {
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
      access_token_hash: {
        type: Sequelize.STRING(64),
        allowNull: false,
      },
      refresh_token_hash: {
        type: Sequelize.STRING(64),
        allowNull: false,
        unique: true,
      },
      ip_address: { type: Sequelize.STRING(64) },
      user_agent: { type: Sequelize.TEXT },
      last_used_at: { type: Sequelize.DATE },
      expires_at: {
        type: Sequelize.DATE,
        allowNull: false,
      },
      revoked_at: { type: Sequelize.DATE },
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

    await queryInterface.addIndex('auth_sessions', ["user_id"], { name: "auth_sessions_user_id" });
    await queryInterface.addIndex('auth_sessions', ["expires_at"], { name: "auth_sessions_expires_at" });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.dropTable('auth_sessions');
  },
};
