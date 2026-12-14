'use strict'

module.exports = {
  async up(queryInterface, Sequelize) {
    const columns = await queryInterface.describeTable('rejection_returns')
    if (!columns.unit) {
      await queryInterface.addColumn('rejection_returns', 'unit', {
        type: Sequelize.STRING(50),
        allowNull: true,
      })
    }

    await queryInterface.sequelize.query(`
      UPDATE rejection_returns rr
      SET unit = p.unit, updated_at = NOW()
      FROM parts p
      WHERE rr.plant_id = p.plant_id
        AND rr.deleted_at IS NULL
        AND p.deleted_at IS NULL
        AND rr.part_number = p.part_no
        AND (rr.unit IS NULL OR rr.unit = '')
    `)

    await queryInterface.sequelize.query(`
      UPDATE rejection_returns rr
      SET unit = pil.unit, updated_at = NOW()
      FROM purchase_inward_lines pil
      WHERE rr.deleted_at IS NULL
        AND rr.purchase_inward_line_id = pil.id
        AND pil.unit IS NOT NULL
        AND (rr.unit IS NULL OR rr.unit = '')
    `)
  },

  async down(queryInterface) {
    const columns = await queryInterface.describeTable('rejection_returns')
    if (columns.unit) await queryInterface.removeColumn('rejection_returns', 'unit')
  },
}
