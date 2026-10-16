'use strict'

// ─────────────────────────────────────────────────────────────────────────────
// Migration: add-heat-code
// Created by: npm run migrate:new -- material-service add-heat-code --table purchase_inward_lines --column heat_code
// Service:    material-service
//
// THE ORM FLOW (model + migration → run → column exists):
//   1. MODEL — add this field to apps/material-service/src/models/PurchaseInwardLine.js:
//        heat_code: { type: DataTypes.STRING(100), allowNull: true }
//
//   2. THIS FILE — already prepared: adds column "heat_code" to "purchase_inward_lines".
//      Review it, adjust allowNull/type if needed. Do NOT touch other files.
//
//   3. RUN — apply it (runs exactly once):
//        cd backend && npm run migrate -- material-service
//      VERIFY:
//        npm run migrate:status        → this file shows "executed"
//
//   Never edit this file after it has run — add a NEW migration instead.
// ─────────────────────────────────────────────────────────────────────────────

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // Create column "heat_code" on table "purchase_inward_lines"
    await queryInterface.addColumn('purchase_inward_lines', 'heat_code', {
      type: Sequelize.STRING(100),
      allowNull: true,          // set false + defaultValue if the column must be mandatory
    });
    // Create column "heat_code" on table "material_issues"
    await queryInterface.addColumn('material_issues', 'heat_code', {
      type: Sequelize.STRING(100),
      allowNull: true,
    });
  },

  async down(queryInterface, Sequelize) {
    // Exact reverse of up(): remove the columns we added
    await queryInterface.removeColumn('material_issues', 'heat_code');
    await queryInterface.removeColumn('purchase_inward_lines', 'heat_code');
  },
};
