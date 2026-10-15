'use strict'

// GENERATED FROM MODELS — apps/notification-service/migrations/notification_logs
// Source of truth: the model (see script header). Do not edit by hand.
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // Pre-existing database (adopted): table already there → record and stop
    const rows = await queryInterface.sequelize.query(
      "SELECT to_regclass('public.notification_logs') AS t",
      { type: 'SELECT' }
    );
    if (rows[0].t) return;

    await queryInterface.createTable('notification_logs', {
      id: {
        type: Sequelize.UUID,
        allowNull: false,
        primaryKey: true,
        defaultValue: Sequelize.UUIDV4,
      },
      event_key: {
        type: Sequelize.STRING(100),
        allowNull: false,
        references: { model: "notification_preferences", key: "event_key" },
        onDelete: "CASCADE",
        onUpdate: "CASCADE",
      },
      subject: {
        type: Sequelize.STRING(500),
        allowNull: false,
      },
      recipients: {
        type: Sequelize.JSONB,
        defaultValue: [],
      },
      cc_recipients: {
        type: Sequelize.JSONB,
        defaultValue: [],
      },
      status: {
        type: Sequelize.STRING(50),
        allowNull: false,
        defaultValue: "pending",
      },
      error: { type: Sequelize.TEXT },
      sent_at: { type: Sequelize.DATE },
      createdAt: {
        type: Sequelize.DATE,
        allowNull: false,
      },
      updatedAt: {
        type: Sequelize.DATE,
        allowNull: false,
      },
      deletedAt: { type: Sequelize.DATE }
    });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.dropTable('notification_logs');
  },
};
