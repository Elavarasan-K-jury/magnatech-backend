'use strict'

const EXTRACT_CODE = `CASE
  WHEN position(' - ' in product_no_name) > 0 THEN split_part(product_no_name, ' - ', 1)
  WHEN position(' / ' in product_no_name) > 0 THEN split_part(product_no_name, ' / ', 1)
  ELSE product_no_name
END`

module.exports = {
  async up(queryInterface, Sequelize) {
    for (const table of ['quotation_lines', 'customer_order_lines', 'work_orders']) {
      const columns = await queryInterface.describeTable(table)
      if (!columns.unit) {
        await queryInterface.addColumn(table, 'unit', {
          type: Sequelize.STRING(50),
          allowNull: true,
        })
      }
    }

    for (const table of ['quotation_lines', 'customer_order_lines']) {
      await queryInterface.sequelize.query(`
        UPDATE ${table} t
        SET unit = p.unit, updated_at = NOW()
        FROM products p
        WHERE t.deleted_at IS NULL
          AND p.deleted_at IS NULL
          AND p.id::text = t.product_id
          AND (t.unit IS NULL OR t.unit = '')
      `)
      await queryInterface.sequelize.query(`
        UPDATE ${table} t
        SET unit = p.unit, updated_at = NOW()
        FROM products p
        WHERE t.deleted_at IS NULL
          AND p.deleted_at IS NULL
          AND p.product_no = (${EXTRACT_CODE})
          AND (t.unit IS NULL OR t.unit = '')
      `)
      await queryInterface.sequelize.query(`
        UPDATE ${table}
        SET unit = 'pcs', updated_at = NOW()
        WHERE unit IS NULL OR unit = ''
      `)
    }

    await queryInterface.sequelize.query(`
      UPDATE work_orders t
      SET unit = p.unit, updated_at = NOW()
      FROM products p
      WHERE t.deleted_at IS NULL
        AND p.deleted_at IS NULL
        AND p.id::text = t.product_id
        AND (t.unit IS NULL OR t.unit = '')
    `)
    await queryInterface.sequelize.query(`
      UPDATE work_orders t
      SET unit = p.unit, updated_at = NOW()
      FROM products p
      WHERE t.deleted_at IS NULL
        AND p.deleted_at IS NULL
        AND p.product_no = (CASE
          WHEN position(' - ' in t.part_number_name) > 0 THEN split_part(t.part_number_name, ' - ', 1)
          WHEN position(' / ' in t.part_number_name) > 0 THEN split_part(t.part_number_name, ' / ', 1)
          ELSE t.part_number_name
        END)
        AND (t.unit IS NULL OR t.unit = '')
    `)
    await queryInterface.sequelize.query(`
      UPDATE work_orders
      SET unit = 'pcs', updated_at = NOW()
      WHERE unit IS NULL OR unit = ''
    `)
  },

  async down(queryInterface) {
    await queryInterface.removeColumn('work_orders', 'unit')
    await queryInterface.removeColumn('customer_order_lines', 'unit')
    await queryInterface.removeColumn('quotation_lines', 'unit')
  },
}
