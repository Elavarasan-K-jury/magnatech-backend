'use strict'

// GENERATED FROM MODELS — apps/material-service/migrations/purchase_inward_lines
// Source of truth: the model (see script header). Do not edit by hand.
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // Pre-existing database (adopted): table already there → record and stop
    const rows = await queryInterface.sequelize.query(
      "SELECT to_regclass('public.purchase_inward_lines') AS t",
      { type: 'SELECT' }
    );
    if (rows[0].t) return;

    await queryInterface.createTable('purchase_inward_lines', {
      id: {
        type: Sequelize.UUID,
        allowNull: false,
        primaryKey: true,
        defaultValue: Sequelize.UUIDV4,
      },
      purchase_inward_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: "purchase_inwards", key: "id" },
        onDelete: "CASCADE",
        onUpdate: "CASCADE",
      },
      purchase_order_line_id: { type: Sequelize.UUID },
      part_number: { type: Sequelize.STRING(100) },
      description: { type: Sequelize.TEXT },
      revision: { type: Sequelize.STRING(50) },
      quantity_ordered: { type: Sequelize.DECIMAL(15, 4) },
      quantity_received: {
        type: Sequelize.DECIMAL(15, 4),
        allowNull: false,
      },
      required_date: { type: Sequelize.DATEONLY },
      inspection_status: {
        type: Sequelize.STRING(20),
        allowNull: false,
        defaultValue: "pending",
      },
      quantity_accepted: { type: Sequelize.DECIMAL(15, 4) },
      quantity_rejected: { type: Sequelize.DECIMAL(15, 4) },
      rejection_reason: { type: Sequelize.STRING(500) },
      inspected_by: { type: Sequelize.STRING(100) },
      inspected_at: { type: Sequelize.DATE },
      quantity_returned: { type: Sequelize.DECIMAL(15, 4) },
      return_denote: { type: Sequelize.STRING(100) },
      returned_at: { type: Sequelize.DATE },
      make: { type: Sequelize.STRING(200) },
      manufacturer: { type: Sequelize.STRING(200) },
      heat_code: { type: Sequelize.STRING(100) },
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
    await queryInterface.dropTable('purchase_inward_lines');
  },
};
