'use strict'

// ─────────────────────────────────────────────────────────────────────────────
// Migration: add-revision-to-sub-assemblies
// Created by: npm run migrate:new -- engineering-service add-revision-to-sub-assemblies --table sub_assemblies --column revision
// Service:    engineering-service
//
// THE ORM FLOW (model + migration → run → column exists):
//   1. MODEL — add this field to apps/engineering-service/src/models/SubAssembly.js:
//        revision: { type: DataTypes.STRING, allowNull: true }
//
//   2. THIS FILE — already prepared: adds column "revision" to "sub_assemblies".
//      Review it, adjust allowNull/type if needed. Do NOT touch other files.
//
//   3. RUN — apply it (runs exactly once):
//        cd backend && npm run migrate -- engineering-service
//      VERIFY:
//        npm run migrate:status        → this file shows "executed"
//
//   Never edit this file after it has run — add a NEW migration instead.
// ─────────────────────────────────────────────────────────────────────────────

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // Create column "revision" on table "sub_assemblies"
    await queryInterface.addColumn('sub_assemblies', 'revision', {
      type: Sequelize.STRING,
      allowNull: true,          // set false + defaultValue if the column must be mandatory
    });
  },

  async down(queryInterface, Sequelize) {
    // Exact reverse of up(): remove the column we added
    await queryInterface.removeColumn('sub_assemblies', 'revision');
  },
};
