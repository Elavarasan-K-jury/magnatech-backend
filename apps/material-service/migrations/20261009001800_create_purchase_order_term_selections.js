'use strict'

// GENERATED FROM MODELS — apps/material-service/migrations/purchase_order_term_selections
// Source of truth: the model (see script header). Do not edit by hand.
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // Pre-existing database (adopted): table already there → record and stop
    const rows = await queryInterface.sequelize.query(
      "SELECT to_regclass('public.purchase_order_term_selections') AS t",
      { type: 'SELECT' }
    );
    if (rows[0].t) return;

    await queryInterface.createTable('purchase_order_term_selections', {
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
      term_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: "purchase_order_terms", key: "id" },
        onDelete: "CASCADE",
        onUpdate: "CASCADE",
      },
      is_checked: {
        type: Sequelize.BOOLEAN,
        defaultValue: true,
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
      },
      deleted_at: { type: Sequelize.DATE }
    });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.dropTable('purchase_order_term_selections');
  },
};
