'use strict'

// GENERATED FROM MODELS — apps/training-service/migrations/training_plan_items
// Source of truth: the model (see script header). Do not edit by hand.
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // Pre-existing database (adopted): table already there → record and stop
    const rows = await queryInterface.sequelize.query(
      "SELECT to_regclass('public.training_plan_items') AS t",
      { type: 'SELECT' }
    );
    if (rows[0].t) return;

    await queryInterface.createTable('training_plan_items', {
      id: {
        type: Sequelize.UUID,
        allowNull: false,
        primaryKey: true,
        defaultValue: Sequelize.UUIDV4,
      },
      plan_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: "training_plans", key: "id" },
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
      sort_order: {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 0,
      },
      is_required: {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: true,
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
    await queryInterface.dropTable('training_plan_items');
  },
};
