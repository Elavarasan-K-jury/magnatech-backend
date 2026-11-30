'use strict'

// ─────────────────────────────────────────────────────────────────────────────
// Migration: add-manufacturing-no-to-outsourcing-order-line-materials
// Created by: npm run migrate:new -- material-service add-manufacturing-no-to-outsourcing-order-line-materials --table outsourcing_order_line_materials --column manufacturing_no
// Service:    material-service
//
// THE ORM FLOW (model + migration → run → column exists):
//   1. MODEL — add this field to apps/material-service/src/models/OutsourcingOrderLineMaterial.js:
//        manufacturing_no: { type: DataTypes.JSONB, allowNull: true }
//
//   2. THIS FILE — already prepared: adds column "manufacturing_no" to "outsourcing_order_line_materials".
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
    // Create column "manufacturing_no" on table "outsourcing_order_line_materials"
    await queryInterface.addColumn('outsourcing_order_line_materials', 'manufacturing_no', {
      type: Sequelize.JSONB,
      allowNull: true,          // set false + defaultValue if the column must be mandatory
    });

    const partsTable = await queryInterface.sequelize.query(
      "SELECT to_regclass('public.parts') AS t",
      { type: 'SELECT' }
    )
    if (partsTable[0].t) {
      await queryInterface.sequelize.query(`
        UPDATE outsourcing_order_line_materials material
        SET manufacturing_no = part.manufacturing_no
        FROM parts part
        WHERE material.part_id = part.id
          AND material.manufacturing_no IS NULL
          AND part.manufacturing_no IS NOT NULL
      `)
    }
  },

  async down(queryInterface, Sequelize) {
    // Exact reverse of up(): remove the column we added
    await queryInterface.removeColumn('outsourcing_order_line_materials', 'manufacturing_no');
  },
};
