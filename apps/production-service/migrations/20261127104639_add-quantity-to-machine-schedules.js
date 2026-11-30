'use strict'

// ─────────────────────────────────────────────────────────────────────────────
// Migration: add-quantity-to-machine-schedules
// Created by: npm run migrate:new -- production-service add-quantity-to-machine-schedules --table machine_schedules --column quantity
// Service:    production-service
//
// THE ORM FLOW (model + migration → run → column exists):
//   1. MODEL — add this field to apps/production-service/src/models/MachineSchedule.js:
//        quantity: { type: DataTypes.INTEGER, allowNull: true }
//
//   2. THIS FILE — already prepared: adds column "quantity" to "machine_schedules".
//      Review it, adjust allowNull/type if needed. Do NOT touch other files.
//
//   3. RUN — apply it (runs exactly once):
//        cd backend && npm run migrate -- production-service
//      VERIFY:
//        npm run migrate:status        → this file shows "executed"
//
//   Never edit this file after it has run — add a NEW migration instead.
// ─────────────────────────────────────────────────────────────────────────────

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // Create column "quantity" on table "machine_schedules"
    await queryInterface.addColumn('machine_schedules', 'quantity', {
      type: Sequelize.INTEGER,
      allowNull: true,          // set false + defaultValue if the column must be mandatory
    });
  },

  async down(queryInterface, Sequelize) {
    // Exact reverse of up(): remove the column we added
    await queryInterface.removeColumn('machine_schedules', 'quantity');
  },
};
