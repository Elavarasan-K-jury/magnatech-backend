'use strict'

// GENERATED FROM MODELS — apps/auth-service/migrations/security_audit
// Source of truth: the model (see script header). Do not edit by hand.
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // Pre-existing database (adopted): table already there → record and stop
    const rows = await queryInterface.sequelize.query(
      "SELECT to_regclass('public.security_audit') AS t",
      { type: 'SELECT' }
    );
    if (rows[0].t) return;

    await queryInterface.createTable('security_audit', {
      id: {
        type: Sequelize.UUID,
        allowNull: false,
        primaryKey: true,
        defaultValue: Sequelize.UUIDV4,
      },
      event_type: {
        type: Sequelize.STRING(50),
        allowNull: false,
      },
      user_id: { type: Sequelize.UUID },
      ip: { type: Sequelize.STRING(45) },
      details: { type: Sequelize.JSONB },
      severity: {
        type: Sequelize.STRING(20),
        defaultValue: "INFO",
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
      }
    });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.dropTable('security_audit');
  },
};
