'use strict'

// Sub Assembly attribution for material requirements and shortage rows.
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    const mrColumns = await queryInterface.describeTable('material_requirements')
    if (!mrColumns.sub_assembly_id) {
      await queryInterface.addColumn('material_requirements', 'sub_assembly_id', { type: Sequelize.UUID, allowNull: true })
    }
    if (!mrColumns.sub_assembly_code) {
      await queryInterface.addColumn('material_requirements', 'sub_assembly_code', { type: Sequelize.STRING(100), allowNull: true })
    }
    if (!mrColumns.sub_assembly_name) {
      await queryInterface.addColumn('material_requirements', 'sub_assembly_name', { type: Sequelize.STRING(500), allowNull: true })
    }
    if (!mrColumns.sub_assembly_breakdown) {
      await queryInterface.addColumn('material_requirements', 'sub_assembly_breakdown', { type: Sequelize.JSONB, allowNull: true })
    }
    await queryInterface.sequelize.query(
      'CREATE INDEX IF NOT EXISTS "material_requirements_sub_assembly" ON "material_requirements" ("sub_assembly_id")'
    )

    const shortageColumns = await queryInterface.describeTable('stock_shortages')
    if (!shortageColumns.product_part_no) {
      await queryInterface.addColumn('stock_shortages', 'product_part_no', { type: Sequelize.STRING(100), allowNull: true })
    }
    if (!shortageColumns.product_part_name) {
      await queryInterface.addColumn('stock_shortages', 'product_part_name', { type: Sequelize.STRING(200), allowNull: true })
    }
    if (!shortageColumns.sub_assembly_code) {
      await queryInterface.addColumn('stock_shortages', 'sub_assembly_code', { type: Sequelize.STRING(100), allowNull: true })
    }
    if (!shortageColumns.sub_assembly_name) {
      await queryInterface.addColumn('stock_shortages', 'sub_assembly_name', { type: Sequelize.STRING(500), allowNull: true })
    }
    if (!shortageColumns.sub_assembly_breakdown) {
      await queryInterface.addColumn('stock_shortages', 'sub_assembly_breakdown', { type: Sequelize.JSONB, allowNull: true })
    }
  },

  async down(queryInterface) {
    const mrColumns = await queryInterface.describeTable('material_requirements')
    for (const column of ['sub_assembly_breakdown', 'sub_assembly_name', 'sub_assembly_code', 'sub_assembly_id']) {
      if (mrColumns[column]) await queryInterface.removeColumn('material_requirements', column)
    }
    const shortageColumns = await queryInterface.describeTable('stock_shortages')
    for (const column of ['sub_assembly_breakdown', 'sub_assembly_name', 'sub_assembly_code', 'product_part_name', 'product_part_no']) {
      if (shortageColumns[column]) await queryInterface.removeColumn('stock_shortages', column)
    }
  },
}
