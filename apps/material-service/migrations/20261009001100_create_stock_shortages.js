'use strict'

// GENERATED FROM MODELS — apps/material-service/migrations/stock_shortages
// Source of truth: the model (see script header). Do not edit by hand.
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // Pre-existing database (adopted): table already there → record and stop
    const rows = await queryInterface.sequelize.query(
      "SELECT to_regclass('public.stock_shortages') AS t",
      { type: 'SELECT' }
    );
    if (rows[0].t) return;

    await queryInterface.createTable('stock_shortages', {
      id: {
        type: Sequelize.UUID,
        allowNull: false,
        primaryKey: true,
        defaultValue: Sequelize.UUIDV4,
      },
      requirement_id: { type: Sequelize.UUID },
      mr_number: { type: Sequelize.STRING(100) },
      work_order_id: { type: Sequelize.UUID },
      work_order_batch_number: { type: Sequelize.STRING(100) },
      part_number: {
        type: Sequelize.STRING(200),
        allowNull: false,
      },
      part_name: { type: Sequelize.STRING(500) },
      unit: { type: Sequelize.STRING(50) },
      required_qty: {
        type: Sequelize.DECIMAL(15, 4),
        allowNull: false,
        defaultValue: 0,
      },
      pending_qty: {
        type: Sequelize.DECIMAL(15, 4),
        allowNull: false,
        defaultValue: 0,
      },
      status: {
        type: Sequelize.STRING(20),
        allowNull: false,
        defaultValue: "open",
      },
      po_id: { type: Sequelize.UUID },
      po_number: { type: Sequelize.STRING(100) },
      inward_id: { type: Sequelize.UUID },
      accepted_qty: {
        type: Sequelize.DECIMAL(15, 4),
        allowNull: false,
        defaultValue: 0,
      },
      rejected_qty: {
        type: Sequelize.DECIMAL(15, 4),
        allowNull: false,
        defaultValue: 0,
      },
      last_inspected_at: { type: Sequelize.DATE },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
      },
      updated_at: {
        type: Sequelize.DATE,
        allowNull: false,
      }
    });

    await queryInterface.addIndex('stock_shortages', ["status"], { name: "stock_shortages_status" });
    await queryInterface.addIndex('stock_shortages', ["part_number"], { name: "stock_shortages_part_number" });
    await queryInterface.addIndex('stock_shortages', ["requirement_id"], { name: "stock_shortages_requirement_id", unique: true });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.dropTable('stock_shortages');
  },
};
