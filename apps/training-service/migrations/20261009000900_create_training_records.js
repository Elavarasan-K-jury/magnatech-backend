'use strict'

// GENERATED FROM MODELS — apps/training-service/migrations/training_records
// Source of truth: the model (see script header). Do not edit by hand.
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // Pre-existing database (adopted): table already there → record and stop
    const rows = await queryInterface.sequelize.query(
      "SELECT to_regclass('public.training_records') AS t",
      { type: 'SELECT' }
    );
    if (rows[0].t) return;

    await queryInterface.createTable('training_records', {
      id: {
        type: Sequelize.UUID,
        allowNull: false,
        primaryKey: true,
        defaultValue: Sequelize.UUIDV4,
      },
      assignment_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: "training_assignments", key: "id" },
        onDelete: "CASCADE",
        onUpdate: "CASCADE",
      },
      training_item_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: "training_items", key: "id" },
        onDelete: "CASCADE",
        onUpdate: "CASCADE",
      },
      user_id: {
        type: Sequelize.UUID,
        allowNull: false,
      },
      status: {
        type: Sequelize.ENUM("not_started", "in_progress", "completed", "failed"),
        allowNull: false,
        defaultValue: "not_started",
      },
      started_at: { type: Sequelize.DATE },
      completed_at: { type: Sequelize.DATE },
      score: { type: Sequelize.INTEGER },
      time_spent_minutes: { type: Sequelize.INTEGER },
      notes: { type: Sequelize.TEXT },
      document_viewed: {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: false,
      },
      video_watched: {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: false,
      },
      video_watch_percent: {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 0,
      },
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
    await queryInterface.dropTable('training_records');
  },
};
