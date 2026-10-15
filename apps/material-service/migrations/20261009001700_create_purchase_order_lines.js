'use strict'

// GENERATED FROM MODELS — apps/material-service/migrations/purchase_order_lines
// Source of truth: the model (see script header). Do not edit by hand.
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // Pre-existing database (adopted): table already there → record and stop
    const rows = await queryInterface.sequelize.query(
      "SELECT to_regclass('public.purchase_order_lines') AS t",
      { type: 'SELECT' }
    );
    if (rows[0].t) return;

    await queryInterface.createTable('purchase_order_lines', {
      id: {
        type: Sequelize.UUID,
        allowNull: false,
        primaryKey: true,
        defaultValue: Sequelize.UUIDV4,
      },
      purchase_order_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: "purchase_orders", key: "id" },
        onDelete: "CASCADE",
        onUpdate: "CASCADE",
      },
      part_number: { type: Sequelize.STRING(100) },
      description: { type: Sequelize.TEXT },
      revision: { type: Sequelize.STRING(50) },
      quantity: {
        type: Sequelize.INTEGER,
        allowNull: false,
      },
      required_date: { type: Sequelize.DATEONLY },
      note: { type: Sequelize.TEXT },
      unit_price: { type: Sequelize.DECIMAL(15, 2) },
      discount: {
        type: Sequelize.DECIMAL(15, 2),
        defaultValue: 0,
      },
      taxable_amount: { type: Sequelize.DECIMAL(15, 2) },
      make: { type: Sequelize.STRING(200) },
      manufacturer: { type: Sequelize.STRING(200) },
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
    await queryInterface.dropTable('purchase_order_lines');
  },
};
