'use strict'

// GENERATED FROM MODELS — apps/material-service/migrations/purchase_inwards
// Source of truth: the model (see script header). Do not edit by hand.
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // Pre-existing database (adopted): table already there → record and stop
    const rows = await queryInterface.sequelize.query(
      "SELECT to_regclass('public.purchase_inwards') AS t",
      { type: 'SELECT' }
    );
    if (rows[0].t) return;

    await queryInterface.createTable('purchase_inwards', {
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
      supplier_id: { type: Sequelize.UUID },
      supplier_name: {
        type: Sequelize.STRING(500),
        allowNull: false,
      },
      order_number: {
        type: Sequelize.STRING(100),
        allowNull: false,
      },
      dc_reference: { type: Sequelize.STRING(100) },
      dc_date: { type: Sequelize.DATEONLY },
      status: {
        type: Sequelize.STRING(20),
        defaultValue: "open",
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
    await queryInterface.dropTable('purchase_inwards');
  },
};
