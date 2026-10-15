'use strict'

// GENERATED FROM MODELS — apps/material-service/migrations/order_registers
// Source of truth: the model (see script header). Do not edit by hand.
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // Pre-existing database (adopted): table already there → record and stop
    const rows = await queryInterface.sequelize.query(
      "SELECT to_regclass('public.order_registers') AS t",
      { type: 'SELECT' }
    );
    if (rows[0].t) return;

    await queryInterface.createTable('order_registers', {
      id: {
        type: Sequelize.UUID,
        allowNull: false,
        primaryKey: true,
        defaultValue: Sequelize.UUIDV4,
      },
      order_number: {
        type: Sequelize.STRING(100),
        allowNull: false,
      },
      customer_id: {
        type: Sequelize.UUID,
        references: { model: "customers", key: "id" },
        onDelete: "SET NULL",
        onUpdate: "CASCADE",
      },
      contract_ref: { type: Sequelize.STRING(100) },
      description: { type: Sequelize.TEXT },
      quantity: {
        type: Sequelize.DECIMAL(15, 4),
        allowNull: false,
      },
      unit: { type: Sequelize.STRING(20) },
      expected_date: { type: Sequelize.DATEONLY },
      status: {
        type: Sequelize.STRING(20),
        defaultValue: "pending",
      },
      notes: { type: Sequelize.TEXT },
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
    await queryInterface.dropTable('order_registers');
  },
};
