'use strict'

// ─────────────────────────────────────────────────────────────────────────────
// Migration: add-rm-picklist-issue-fields-to-material-issues
// Created by: npm run migrate:new -- material-service add-rm-picklist-issue-fields-to-material-issues --table material_issues --column issue_type
// Service:    material-service
//
// THE ORM FLOW (model + migration → run → column exists):
//   1. MODEL — add this field to apps/material-service/src/models/MaterialIssue.js:
//        issue_type: { type: DataTypes.STRING(20), allowNull: true }
//
//   2. THIS FILE — already prepared: adds column "issue_type" to "material_issues".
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
    await queryInterface.addColumn('material_issues', 'issue_type', {
      type: Sequelize.STRING(20),
      allowNull: false,
      defaultValue: 'direct',
    })
    await queryInterface.addColumn('material_issues', 'rm_picklist_number', {
      type: Sequelize.STRING(100),
      allowNull: true,
    })
    await queryInterface.addColumn('material_issues', 'outsourcing_order_id', {
      type: Sequelize.UUID,
      allowNull: true,
    })
    await queryInterface.addColumn('material_issues', 'outsourcing_po_number', {
      type: Sequelize.STRING(100),
      allowNull: true,
    })
    await queryInterface.addColumn('material_issues', 'outsourcing_order_line_id', {
      type: Sequelize.UUID,
      allowNull: true,
    })
    await queryInterface.addColumn('material_issues', 'outsourcing_order_line_material_id', {
      type: Sequelize.UUID,
      allowNull: true,
    })
    await queryInterface.addColumn('material_issues', 'sub_assembly_id', {
      type: Sequelize.UUID,
      allowNull: true,
    })
    await queryInterface.addColumn('material_issues', 'sub_assembly_code', {
      type: Sequelize.STRING(100),
      allowNull: true,
    })
    await queryInterface.addColumn('material_issues', 'sub_assembly_name', {
      type: Sequelize.STRING(500),
      allowNull: true,
    })
    await queryInterface.addColumn('material_issues', 'required_qty', {
      type: Sequelize.DECIMAL(15, 4),
      allowNull: true,
    })
    await queryInterface.addColumn('material_issues', 'unit', {
      type: Sequelize.STRING(50),
      allowNull: true,
    })

    await queryInterface.sequelize.query(
      "UPDATE material_issues SET issue_type = 'direct' WHERE issue_type IS NULL"
    )

    await queryInterface.addIndex('material_issues', ['issue_type'], {
      name: 'material_issues_issue_type',
    })
    await queryInterface.addIndex('material_issues', ['rm_picklist_number'], {
      name: 'material_issues_rm_picklist_number',
    })
    await queryInterface.addIndex('material_issues', ['outsourcing_order_line_material_id'], {
      name: 'material_issues_os_line_material',
    })
  },

  async down(queryInterface) {
    await queryInterface.removeIndex('material_issues', 'material_issues_os_line_material')
    await queryInterface.removeIndex('material_issues', 'material_issues_rm_picklist_number')
    await queryInterface.removeIndex('material_issues', 'material_issues_issue_type')
    await queryInterface.removeColumn('material_issues', 'unit')
    await queryInterface.removeColumn('material_issues', 'required_qty')
    await queryInterface.removeColumn('material_issues', 'sub_assembly_name')
    await queryInterface.removeColumn('material_issues', 'sub_assembly_code')
    await queryInterface.removeColumn('material_issues', 'sub_assembly_id')
    await queryInterface.removeColumn('material_issues', 'outsourcing_order_line_material_id')
    await queryInterface.removeColumn('material_issues', 'outsourcing_order_line_id')
    await queryInterface.removeColumn('material_issues', 'outsourcing_po_number')
    await queryInterface.removeColumn('material_issues', 'outsourcing_order_id')
    await queryInterface.removeColumn('material_issues', 'rm_picklist_number')
    await queryInterface.removeColumn('material_issues', 'issue_type')
  },
}
