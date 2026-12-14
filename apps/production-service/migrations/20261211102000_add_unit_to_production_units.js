'use strict'

function extractCode(column) {
  return `CASE
    WHEN position(' - ' in ${column}) > 0 THEN split_part(${column}, ' - ', 1)
    WHEN position(' / ' in ${column}) > 0 THEN split_part(${column}, ' / ', 1)
    ELSE ${column}
  END`
}

module.exports = {
  async up(queryInterface, Sequelize) {
    for (const table of ['production_batches', 'route_cards']) {
      const columns = await queryInterface.describeTable(table)
      if (!columns.unit) {
        await queryInterface.addColumn(table, 'unit', {
          type: Sequelize.STRING(50),
          allowNull: true,
        })
      }
    }

    await queryInterface.sequelize.query(`
      UPDATE production_batches t
      SET unit = p.unit, updated_at = NOW()
      FROM products p
      WHERE t.deleted_at IS NULL
        AND p.deleted_at IS NULL
        AND p.id::text = t.product_id
        AND (t.unit IS NULL OR t.unit = '')
    `)
    await queryInterface.sequelize.query(`
      UPDATE production_batches t
      SET unit = p.unit, updated_at = NOW()
      FROM products p
      WHERE t.deleted_at IS NULL
        AND p.deleted_at IS NULL
        AND p.product_no = t.product_no
        AND (t.unit IS NULL OR t.unit = '')
    `)
    await queryInterface.sequelize.query(`
      UPDATE production_batches SET unit = 'pcs', updated_at = NOW()
      WHERE unit IS NULL OR unit = ''
    `)

    await queryInterface.sequelize.query(`
      UPDATE route_cards t
      SET unit = b.unit, updated_at = NOW()
      FROM production_batches b
      WHERE t.deleted_at IS NULL
        AND b.deleted_at IS NULL
        AND b.id = t.batch_id
        AND (t.unit IS NULL OR t.unit = '')
    `)
    await queryInterface.sequelize.query(`
      UPDATE route_cards t
      SET unit = p.unit, updated_at = NOW()
      FROM products p
      WHERE t.deleted_at IS NULL
        AND p.deleted_at IS NULL
        AND p.id::text = t.product_id
        AND (t.unit IS NULL OR t.unit = '')
    `)
    await queryInterface.sequelize.query(`
      UPDATE route_cards t
      SET unit = p.unit, updated_at = NOW()
      FROM products p
      WHERE t.deleted_at IS NULL
        AND p.deleted_at IS NULL
        AND p.product_no = (${extractCode('t.part_number_name')})
        AND (t.unit IS NULL OR t.unit = '')
    `)
    await queryInterface.sequelize.query(`
      UPDATE route_cards SET unit = 'pcs', updated_at = NOW()
      WHERE unit IS NULL OR unit = ''
    `)
  },

  async down(queryInterface) {
    await queryInterface.removeColumn('route_cards', 'unit')
    await queryInterface.removeColumn('production_batches', 'unit')
  },
}
