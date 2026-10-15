'use strict'

// GENERATED FROM MODELS — apps/material-service/migrations/batch_events
// Source of truth: the model (see script header). Do not edit by hand.
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // Pre-existing database (adopted): table already there → record and stop
    const rows = await queryInterface.sequelize.query(
      "SELECT to_regclass('public.batch_events') AS t",
      { type: 'SELECT' }
    );
    if (rows[0].t) return;

    await queryInterface.createTable('batch_events', {
      id: {
        type: Sequelize.UUID,
        allowNull: false,
        primaryKey: true,
        defaultValue: Sequelize.UUIDV4,
      },
      batch_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: "batches", key: "id" },
        onDelete: "CASCADE",
        onUpdate: "CASCADE",
      },
      event_type: {
        type: Sequelize.STRING(50),
        allowNull: false,
      },
      description: { type: Sequelize.TEXT },
      user_id: { type: Sequelize.UUID },
      metadata: { type: Sequelize.JSONB },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
      },
      deleted_at: { type: Sequelize.DATE }
    });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.dropTable('batch_events');
  },
};
