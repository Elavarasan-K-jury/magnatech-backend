'use strict'

// GENERATED FROM MODELS — apps/material-service/migrations/batches
// Source of truth: the model (see script header). Do not edit by hand.
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // Pre-existing database (adopted): table already there → record and stop
    const rows = await queryInterface.sequelize.query(
      "SELECT to_regclass('public.batches') AS t",
      { type: 'SELECT' }
    );
    if (rows[0].t) return;

    await queryInterface.createTable('batches', {
      id: {
        type: Sequelize.UUID,
        allowNull: false,
        primaryKey: true,
        defaultValue: Sequelize.UUIDV4,
      },
      batch_number: {
        type: Sequelize.STRING(100),
        allowNull: false,
      },
      material_inward_line_id: {
        type: Sequelize.UUID,
        references: { model: "material_inward_lines", key: "id" },
        onDelete: "SET NULL",
        onUpdate: "CASCADE",
      },
      parent_batch_id: {
        type: Sequelize.UUID,
        references: { model: "batches", key: "id" },
        onDelete: "SET NULL",
        onUpdate: "CASCADE",
      },
      description: { type: Sequelize.TEXT },
      remarks: { type: Sequelize.TEXT },
      quantity: {
        type: Sequelize.DECIMAL(15, 4),
        allowNull: false,
      },
      unit: { type: Sequelize.STRING(20) },
      alloy_type: { type: Sequelize.STRING(100) },
      heat_number: { type: Sequelize.STRING(100) },
      status: {
        type: Sequelize.STRING(20),
        defaultValue: "open",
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
    await queryInterface.dropTable('batches');
  },
};
