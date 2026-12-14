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
    if (await tableExists(queryInterface, 'material_inward_lines')) {
      if (!(await hasColumn(queryInterface, 'material_inward_lines', 'unit'))) {
        await queryInterface.addColumn('material_inward_lines', 'unit', {
          type: Sequelize.STRING(50),
          allowNull: true,
        })
      }
      await queryInterface.sequelize.query(`
        UPDATE material_inward_lines mil
        SET unit = p.unit, updated_at = NOW()
        FROM parts p
        WHERE mil.plant_id = p.plant_id
          AND mil.deleted_at IS NULL
          AND p.deleted_at IS NULL
          AND (mil.part_id = p.id OR mil.material_code = p.part_no)
          AND (mil.unit IS NULL OR mil.unit = '')
      `)
    }

    if (await tableExists(queryInterface, 'material_returns')) {
      if (!(await hasColumn(queryInterface, 'material_returns', 'unit'))) {
        await queryInterface.addColumn('material_returns', 'unit', {
          type: Sequelize.STRING(50),
          allowNull: true,
        })
      }
      await queryInterface.sequelize.query(`
        UPDATE material_returns mr
        SET unit = p.unit, updated_at = NOW()
        FROM parts p
        WHERE mr.plant_id = p.plant_id
          AND mr.deleted_at IS NULL
          AND p.deleted_at IS NULL
          AND mr.part_number = p.part_no
          AND (mr.unit IS NULL OR mr.unit = '')
      `)
      await queryInterface.sequelize.query(`
        UPDATE material_returns mr
        SET unit = mi.unit, updated_at = NOW()
        FROM material_issues mi
        WHERE mr.deleted_at IS NULL
          AND mi.deleted_at IS NULL
          AND mr.issue_no = mi.issue_no
          AND mi.unit IS NOT NULL
          AND (mr.unit IS NULL OR mr.unit = '')
      `)
    }

    const syncTargets = [
      ['purchase_order_lines', 'part_number'],
      ['purchase_inward_lines', 'part_number'],
      ['incoming_inspections', 'part_number'],
      ['material_issues', 'part_number'],
      ['stock_register', 'part_number'],
      ['stock_shortages', 'part_number'],
      ['material_returns', 'part_number'],
    ]

    for (const [table, column] of syncTargets) {
      if (!(await hasColumn(queryInterface, table, 'unit'))) continue
      const deletedFilter = (await hasColumn(queryInterface, table, 'deleted_at')) ? 't.deleted_at IS NULL AND' : ''
      await queryInterface.sequelize.query(`
        UPDATE ${table} t
        SET unit = p.unit, updated_at = NOW()
        FROM parts p
        WHERE t.plant_id = p.plant_id
          AND ${deletedFilter} p.deleted_at IS NULL
          AND t.${column} = p.part_no
          AND t.unit IS DISTINCT FROM p.unit
      `)
    }
  },

  async down(queryInterface) {
    if (await hasColumn(queryInterface, 'material_returns', 'unit')) {
      await queryInterface.removeColumn('material_returns', 'unit')
    }
    if (await hasColumn(queryInterface, 'material_inward_lines', 'unit')) {
      await queryInterface.removeColumn('material_inward_lines', 'unit')
    }
  },
}
