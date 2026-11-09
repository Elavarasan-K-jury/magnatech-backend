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
    const hasInwardLines = await tableExists(queryInterface, 'purchase_inward_lines')
    const hasInwards = await tableExists(queryInterface, 'purchase_inwards')
    if (!hasInwardLines) return

    await queryInterface.sequelize.query(`
      UPDATE incoming_inspections ii
      SET unit = pil.unit, updated_at = NOW()
      FROM purchase_inward_lines pil
      WHERE ii.unit IS NULL
        AND ii.purchase_inward_line_id = pil.id
        AND pil.unit IS NOT NULL
    `)

    if (!hasInwards) return

    await queryInterface.sequelize.query(`
      WITH src AS (
        SELECT pi.order_number, pil.part_number, pil.unit,
               ROW_NUMBER() OVER (
                 PARTITION BY pi.order_number, pil.part_number
                 ORDER BY COALESCE(pil.inspected_at, pi.dc_date::timestamp) DESC NULLS LAST, pil.updated_at DESC
               ) AS rn
        FROM purchase_inward_lines pil
        JOIN purchase_inwards pi ON pi.id = pil.purchase_inward_id
        WHERE pil.deleted_at IS NULL AND pil.unit IS NOT NULL
          AND pi.order_number IS NOT NULL AND pil.part_number IS NOT NULL
      )
      UPDATE incoming_inspections ii
      SET unit = src.unit, updated_at = NOW()
      FROM src
      WHERE ii.unit IS NULL
        AND src.rn = 1
        AND ii.order_number = src.order_number
        AND ii.part_number = src.part_number
    `)
  },

  async down() {},
}
