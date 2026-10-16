'use strict'

// ─────────────────────────────────────────────────────────────────────────────
// Migration: add-repeat-order
// Created by: npm run migrate:new -- sales-service add-repeat-order --table customer_orders --column is_repeat_order
// Service:    sales-service
//
// THE ORM FLOW (model + migration → run → column exists):
//   1. MODEL — add this field to apps/sales-service/src/models/CustomerOrder.js:
//        is_repeat_order: { type: DataTypes.BOOLEAN, allowNull: true }
//
//   2. THIS FILE — already prepared: adds column "is_repeat_order" to "customer_orders".
//      Review it, adjust allowNull/type if needed. Do NOT touch other files.
//
//   3. RUN — apply it (runs exactly once):
//        cd backend && npm run migrate -- sales-service
//      VERIFY:
//        npm run migrate:status        → this file shows "executed"
//
//   Never edit this file after it has run — add a NEW migration instead.
// ─────────────────────────────────────────────────────────────────────────────

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // Create column "is_repeat_order" on table "customer_orders"
    await queryInterface.addColumn('customer_orders', 'is_repeat_order', {
      type: Sequelize.BOOLEAN,
      allowNull: true,          // set false + defaultValue if the column must be mandatory
    });
  },

  async down(queryInterface, Sequelize) {
    // Exact reverse of up(): remove the column we added
    await queryInterface.removeColumn('customer_orders', 'is_repeat_order');
  },
};
