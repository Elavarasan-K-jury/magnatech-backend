'use strict'

// GENERATED FROM MODELS — apps/material-service/migrations/delivery_challan_lines
// Source of truth: the model (see script header). Do not edit by hand.
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // Pre-existing database (adopted): table already there → record and stop
    const rows = await queryInterface.sequelize.query(
      "SELECT to_regclass('public.delivery_challan_lines') AS t",
      { type: 'SELECT' }
    );
    if (rows[0].t) return;

    await queryInterface.createTable('delivery_challan_lines', {
      id: {
        type: Sequelize.UUID,
        allowNull: false,
        primaryKey: true,
        defaultValue: Sequelize.UUIDV4,
      },
      delivery_challan_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: "delivery_challans", key: "id" },
        onDelete: "CASCADE",
        onUpdate: "CASCADE",
      },
      source_challan_line_id: {
        type: Sequelize.UUID,
        references: { model: "material_inward_lines", key: "id" },
        onDelete: "SET NULL",
        onUpdate: "CASCADE",
      },
      description: { type: Sequelize.TEXT },
      quantity: {
        type: Sequelize.DECIMAL(15, 4),
        allowNull: false,
      },
      remarks: { type: Sequelize.TEXT },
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
    await queryInterface.dropTable('delivery_challan_lines');
  },
};
