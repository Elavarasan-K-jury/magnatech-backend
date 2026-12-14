'use strict'

async function tableExists(queryInterface, tableName) {
  const [row] = await queryInterface.sequelize.query(
    `SELECT to_regclass('public.${tableName}') AS name`,
    { type: queryInterface.sequelize.QueryTypes.SELECT }
  )
  return Boolean(row && row.name)
}

async function hasColumn(queryInterface, tableName, columnName) {
  if (!(await tableExists(queryInterface, tableName))) return false
  const columns = await queryInterface.describeTable(tableName)
  return Boolean(columns[columnName])
}

module.exports = {
  async up(queryInterface, Sequelize) {
    if (!(await hasColumn(queryInterface, 'parts', 'unit'))) {
      await queryInterface.addColumn('parts', 'unit', {
        type: Sequelize.STRING(50),
        allowNull: true,
      })
    }

    const sources = []
    if (await hasColumn(queryInterface, 'stock_register', 'unit')) {
      sources.push(`
        SELECT part_number AS part_no, unit, 1 AS priority
        FROM stock_register
        WHERE deleted_at IS NULL AND unit IS NOT NULL AND unit <> ''
      `)
    }
    if (await hasColumn(queryInterface, 'sub_assembly_materials', 'unit')) {
      sources.push(`
        SELECT part_no, unit, 2 AS priority
        FROM sub_assembly_materials
        WHERE deleted_at IS NULL AND unit IS NOT NULL AND unit <> ''
      `)
    }
    if (await hasColumn(queryInterface, 'material_issues', 'unit')) {
      sources.push(`
        SELECT part_number AS part_no, unit, 3 AS priority
        FROM material_issues
        WHERE deleted_at IS NULL AND unit IS NOT NULL AND unit <> ''
      `)
    }
    if (await hasColumn(queryInterface, 'purchase_order_lines', 'unit')) {
      sources.push(`
        SELECT part_number AS part_no, unit, 4 AS priority
        FROM purchase_order_lines
        WHERE deleted_at IS NULL AND unit IS NOT NULL AND unit <> ''
      `)
    }
    if (await hasColumn(queryInterface, 'purchase_inward_lines', 'unit')) {
      sources.push(`
        SELECT part_number AS part_no, unit, 5 AS priority
        FROM purchase_inward_lines
        WHERE deleted_at IS NULL AND unit IS NOT NULL AND unit <> ''
      `)
    }
    if (await hasColumn(queryInterface, 'incoming_inspections', 'unit')) {
      sources.push(`
        SELECT part_number AS part_no, unit, 6 AS priority
        FROM incoming_inspections
        WHERE deleted_at IS NULL AND unit IS NOT NULL AND unit <> ''
      `)
    }
    if (await hasColumn(queryInterface, 'boms', 'unit')) {
      sources.push(`
        SELECT component_part_no AS part_no, unit, 7 AS priority
        FROM boms
        WHERE deleted_at IS NULL AND component_part_no IS NOT NULL AND unit IS NOT NULL AND unit <> ''
      `)
    }

    if (sources.length > 0) {
      await queryInterface.sequelize.query(`
        WITH candidates AS (
          ${sources.join(' UNION ALL ')}
        ), ranked AS (
          SELECT part_no, unit,
                 ROW_NUMBER() OVER (PARTITION BY part_no ORDER BY priority ASC) AS rn
          FROM candidates
        )
        UPDATE parts p
        SET unit = ranked.unit, updated_at = NOW()
        FROM ranked
        WHERE ranked.rn = 1
          AND ranked.part_no = p.part_no
          AND (p.unit IS NULL OR p.unit = '')
      `)
    }

    await queryInterface.sequelize.query(`
      UPDATE parts SET unit = 'pcs', updated_at = NOW()
      WHERE unit IS NULL OR unit = ''
    `)

    await queryInterface.changeColumn('parts', 'unit', {
      type: Sequelize.STRING(50),
      allowNull: false,
    })

    if (await hasColumn(queryInterface, 'sub_assembly_materials', 'unit')) {
      await queryInterface.sequelize.query(`
        UPDATE sub_assembly_materials sm
        SET unit = p.unit, updated_at = NOW()
        FROM parts p
        WHERE sm.plant_id = p.plant_id
          AND sm.part_id = p.id
          AND sm.deleted_at IS NULL
          AND p.deleted_at IS NULL
          AND sm.unit IS DISTINCT FROM p.unit
      `)
    }

    if (await hasColumn(queryInterface, 'boms', 'unit')) {
      await queryInterface.sequelize.query(`
        UPDATE boms b
        SET unit = p.unit, updated_at = NOW()
        FROM parts p
        WHERE b.plant_id = p.plant_id
          AND b.deleted_at IS NULL
          AND p.deleted_at IS NULL
          AND (b.component_part_id = p.id::text OR b.component_part_no = p.part_no)
          AND b.unit IS DISTINCT FROM p.unit
      `)
    }
  },

  async down(queryInterface) {
    if (await hasColumn(queryInterface, 'parts', 'unit')) {
      await queryInterface.removeColumn('parts', 'unit')
    }
  },
}
