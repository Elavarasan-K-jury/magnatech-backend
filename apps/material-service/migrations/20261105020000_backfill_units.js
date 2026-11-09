'use strict'

async function tableExists(queryInterface, tableName) {
  const [row] = await queryInterface.sequelize.query(
    `SELECT to_regclass('public.${tableName}') AS name`,
    { type: queryInterface.sequelize.QueryTypes.SELECT }
  )
  return Boolean(row && row.name)
}

module.exports = {
  async up(queryInterface) {
    const hasBoms = await tableExists(queryInterface, 'boms')

    if (hasBoms) {
      await queryInterface.sequelize.query(`
        UPDATE purchase_order_lines pol
        SET unit = src.unit, updated_at = NOW()
        FROM (
          SELECT DISTINCT ON (component_part_no) component_part_no, unit
          FROM boms
          WHERE deleted_at IS NULL AND unit IS NOT NULL AND component_part_no IS NOT NULL
          ORDER BY component_part_no, updated_at DESC
        ) src
        WHERE pol.unit IS NULL AND pol.part_number = src.component_part_no
      `)
    }

    await queryInterface.sequelize.query(`
      UPDATE purchase_inward_lines pil
      SET unit = pol.unit, updated_at = NOW()
      FROM purchase_order_lines pol
      WHERE pil.unit IS NULL
        AND pil.purchase_order_line_id = pol.id
        AND pol.unit IS NOT NULL
    `)

    if (hasBoms) {
      await queryInterface.sequelize.query(`
        UPDATE purchase_inward_lines pil
        SET unit = src.unit, updated_at = NOW()
        FROM (
          SELECT DISTINCT ON (component_part_no) component_part_no, unit
          FROM boms
          WHERE deleted_at IS NULL AND unit IS NOT NULL AND component_part_no IS NOT NULL
          ORDER BY component_part_no, updated_at DESC
        ) src
        WHERE pil.unit IS NULL AND pil.part_number = src.component_part_no
      `)
    }

    await queryInterface.sequelize.query(`
      UPDATE stock_register sr
      SET unit = src.unit, last_updated = NOW()
      FROM (
        SELECT DISTINCT ON (part_number) part_number, unit
        FROM purchase_inward_lines
        WHERE deleted_at IS NULL AND unit IS NOT NULL AND part_number IS NOT NULL
        ORDER BY part_number, updated_at DESC
      ) src
      WHERE sr.unit IS NULL AND sr.part_number = src.part_number
    `)

    if (hasBoms) {
      await queryInterface.sequelize.query(`
        UPDATE stock_register sr
        SET unit = src.unit, last_updated = NOW()
        FROM (
          SELECT DISTINCT ON (component_part_no) component_part_no, unit
          FROM boms
          WHERE deleted_at IS NULL AND unit IS NOT NULL AND component_part_no IS NOT NULL
          ORDER BY component_part_no, updated_at DESC
        ) src
        WHERE sr.unit IS NULL AND sr.part_number = src.component_part_no
      `)
    }
  },

  async down() {},
}
