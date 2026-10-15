'use strict'

// GENERATED FROM MODELS — apps/training-service/migrations/training_assignments
// Source of truth: the model (see script header). Do not edit by hand.
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // Pre-existing database (adopted): table already there → record and stop
    const rows = await queryInterface.sequelize.query(
      "SELECT to_regclass('public.training_assignments') AS t",
      { type: 'SELECT' }
    );
    if (rows[0].t) return;

    await queryInterface.createTable('training_assignments', {
      id: {
        type: Sequelize.UUID,
        allowNull: false,
        primaryKey: true,
        defaultValue: Sequelize.UUIDV4,
      },
      assignment_id: {
        type: Sequelize.STRING(50),
        allowNull: false,
      },
      training_plan_id: {
        type: Sequelize.UUID,
        references: { model: "training_plans", key: "id" },
        onDelete: "SET NULL",
        onUpdate: "CASCADE",
      },
      training_item_id: {
        type: Sequelize.UUID,
        references: { model: "training_items", key: "id" },
        onDelete: "SET NULL",
        onUpdate: "CASCADE",
      },
      user_id: {
        type: Sequelize.UUID,
        allowNull: false,
      },
      user_name: { type: Sequelize.STRING(200) },
      assigned_by: { type: Sequelize.UUID },
      assigned_by_name: { type: Sequelize.STRING(200) },
      due_date: { type: Sequelize.DATEONLY },
      started_at: { type: Sequelize.DATE },
      completed_at: { type: Sequelize.DATE },
      status: {
        type: Sequelize.ENUM("pending", "in_progress", "completed", "overdue", "cancelled"),
        allowNull: false,
        defaultValue: "pending",
      },
      progress_percent: {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 0,
      },
      score: { type: Sequelize.INTEGER },
      notes: { type: Sequelize.TEXT },
      certificate_url: { type: Sequelize.STRING(500) },
      completed_by_trainer: {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: false,
      },
      trainer_name: { type: Sequelize.STRING(200) },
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

    await queryInterface.addIndex('training_assignments', ["assignment_id"], { name: "training_assignments_assignment_id", unique: true });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.dropTable('training_assignments');
  },
};
