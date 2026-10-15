'use strict'

// GENERATED FROM MODELS — apps/training-service/migrations/training_plans
// Source of truth: the model (see script header). Do not edit by hand.
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // Pre-existing database (adopted): table already there → record and stop
    const rows = await queryInterface.sequelize.query(
      "SELECT to_regclass('public.training_plans') AS t",
      { type: 'SELECT' }
    );
    if (rows[0].t) return;

    await queryInterface.createTable('training_plans', {
      id: {
        type: Sequelize.UUID,
        allowNull: false,
        primaryKey: true,
        defaultValue: Sequelize.UUIDV4,
      },
      plan_id: {
        type: Sequelize.STRING(50),
        allowNull: false,
      },
      name: {
        type: Sequelize.STRING(300),
        allowNull: false,
      },
      description: { type: Sequelize.TEXT },
      category_id: {
        type: Sequelize.UUID,
        references: { model: "training_categories", key: "id" },
        onDelete: "SET NULL",
        onUpdate: "CASCADE",
      },
      target_audience: { type: Sequelize.STRING(200) },
      validity_days: { type: Sequelize.INTEGER },
      status: {
        type: Sequelize.ENUM("draft", "active", "archived"),
        allowNull: false,
        defaultValue: "draft",
      },
      created_by: { type: Sequelize.UUID },
      updated_by: { type: Sequelize.UUID },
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

    await queryInterface.addIndex('training_plans', ["plan_id"], { name: "training_plans_plan_id", unique: true });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.dropTable('training_plans');
  },
};
