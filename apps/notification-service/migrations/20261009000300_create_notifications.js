'use strict'

// GENERATED FROM MODELS — apps/notification-service/migrations/notifications
// Source of truth: the model (see script header). Do not edit by hand.
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // Pre-existing database (adopted): table already there → record and stop
    const rows = await queryInterface.sequelize.query(
      "SELECT to_regclass('public.notifications') AS t",
      { type: 'SELECT' }
    );
    if (rows[0].t) return;

    await queryInterface.createTable('notifications', {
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
      title: {
        type: Sequelize.STRING(300),
        allowNull: false,
      },
      body: { type: Sequelize.STRING(500) },
      link: { type: Sequelize.STRING(500) },
      data: {
        type: Sequelize.JSONB,
        defaultValue: {},
      },
      user_id: {
        type: Sequelize.UUID,
        allowNull: false,
      },
      read_at: { type: Sequelize.DATE },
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

    await queryInterface.addIndex('notifications', ["user_id", "read_at"], { name: "notifications_user_id_read_at" });
    await queryInterface.addIndex('notifications', ["user_id", "createdAt"], { name: "notifications_user_id_created_at" });
    await queryInterface.addIndex('notifications', ["event_key"], { name: "notifications_event_key" });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.dropTable('notifications');
  },
};
