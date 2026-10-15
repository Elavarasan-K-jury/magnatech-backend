'use strict'

// GENERATED FROM MODELS — apps/notification-service/migrations/notification_preferences
// Source of truth: the model (see script header). Do not edit by hand.
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // Pre-existing database (adopted): table already there → record and stop
    const rows = await queryInterface.sequelize.query(
      "SELECT to_regclass('public.notification_preferences') AS t",
      { type: 'SELECT' }
    );
    if (rows[0].t) return;

    await queryInterface.createTable('notification_preferences', {
      id: {
        type: Sequelize.UUID,
        allowNull: false,
        primaryKey: true,
        defaultValue: Sequelize.UUIDV4,
      },
      event_key: {
        type: Sequelize.STRING(100),
        allowNull: false,
      },
      label: {
        type: Sequelize.STRING(200),
        allowNull: false,
      },
      category: {
        type: Sequelize.STRING(100),
        allowNull: false,
        defaultValue: "general",
      },
      is_enabled: {
        type: Sequelize.BOOLEAN,
        defaultValue: true,
      },
      recipients: {
        type: Sequelize.JSONB,
        defaultValue: [],
      },
      cc_recipients: {
        type: Sequelize.JSONB,
        defaultValue: [],
      },
      subject_template: { type: Sequelize.STRING(500) },
      description: { type: Sequelize.TEXT },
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

    await queryInterface.addIndex('notification_preferences', ["event_key"], { name: "notification_preferences_event_key", unique: true });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.dropTable('notification_preferences');
  },
};
