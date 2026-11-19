'use strict'

const MAIN_PLANT_ID = '00000000-0000-4000-8000-000000000001'
const MAIN_PLANT_CODE = 'MAIN'
const MAIN_PLANT_NAME = 'Main Plant'

async function tableExists(queryInterface, table) {
  const [rows] = await queryInterface.sequelize.query(
    'SELECT to_regclass(:qualified) AS name',
    { replacements: { qualified: `public.${table}` }, type: queryInterface.sequelize.QueryTypes.SELECT },
  )
  return Boolean(rows?.name)
}

async function ensureMainPlant(queryInterface) {
  if (!(await tableExists(queryInterface, 'plants'))) {
    throw new Error('The plants table does not exist. Run the auth-service migrations first.')
  }

  await queryInterface.sequelize.query(
    `INSERT INTO plants (id, name, code, is_active, created_at, updated_at)
     VALUES (:id, :name, :code, true, NOW(), NOW())
     ON CONFLICT (code) DO NOTHING`,
    { replacements: { id: MAIN_PLANT_ID, name: MAIN_PLANT_NAME, code: MAIN_PLANT_CODE } },
  )

  const [rows] = await queryInterface.sequelize.query(
    'SELECT id FROM plants WHERE code = :code LIMIT 1',
    { replacements: { code: MAIN_PLANT_CODE }, type: queryInterface.sequelize.QueryTypes.SELECT },
  )
  if (!rows?.id) throw new Error('Unable to resolve the Main Plant id')
  return rows.id
}

async function addPlantScope(queryInterface, Sequelize, tables) {
  const plantId = await ensureMainPlant(queryInterface)

  for (const table of tables) {
    if (!(await tableExists(queryInterface, table))) continue

    const columns = await queryInterface.describeTable(table)
    if (!columns.plant_id) {
      await queryInterface.addColumn(table, 'plant_id', {
        type: Sequelize.UUID,
        allowNull: true,
      })
    }

    await queryInterface.sequelize.query(
      `UPDATE "${table}" SET plant_id = :plantId WHERE plant_id IS NULL`,
      { replacements: { plantId } },
    )

    const nextColumns = await queryInterface.describeTable(table)
    if (nextColumns.plant_id?.allowNull !== false) {
      await queryInterface.changeColumn(table, 'plant_id', {
        type: Sequelize.UUID,
        allowNull: false,
      })
    }

    await queryInterface.sequelize.query(
      `CREATE INDEX IF NOT EXISTS "idx_${table}_plant_id" ON "${table}" (plant_id)`,
    )
  }

  return plantId
}

async function removePlantScope(queryInterface, tables) {
  for (const table of tables) {
    if (!(await tableExists(queryInterface, table))) continue
    const columns = await queryInterface.describeTable(table)
    if (!columns.plant_id) continue
    await queryInterface.sequelize.query(`DROP INDEX IF EXISTS "idx_${table}_plant_id"`)
    await queryInterface.removeColumn(table, 'plant_id')
  }
}

module.exports = {
  MAIN_PLANT_ID,
  MAIN_PLANT_CODE,
  MAIN_PLANT_NAME,
  ensureMainPlant,
  addPlantScope,
  removePlantScope,
}
