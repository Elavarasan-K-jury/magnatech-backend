'use strict'

const INDEX_NAME = 'quality_plan_lines_plan_sequence'

module.exports = {
  async up(queryInterface, Sequelize) {
    const columns = await queryInterface.describeTable('quality_plan_lines')
    if (!columns.sequence_no) {
      await queryInterface.addColumn('quality_plan_lines', 'sequence_no', {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 0,
      })
    }

    await queryInterface.sequelize.query(`
      WITH ranked AS (
        SELECT id, ROW_NUMBER() OVER (
          PARTITION BY quality_plan_id
          ORDER BY created_at ASC, id ASC
        ) - 1 AS rn
        FROM quality_plan_lines
        WHERE deleted_at IS NULL
      )
      UPDATE quality_plan_lines q
      SET sequence_no = ranked.rn
      FROM ranked
      WHERE q.id = ranked.id
    `)

    const indexes = await queryInterface.showIndex('quality_plan_lines')
    if (!indexes.some((index) => index.name === INDEX_NAME)) {
      await queryInterface.addIndex('quality_plan_lines', ['quality_plan_id', 'sequence_no'], {
        name: INDEX_NAME,
      })
    }
  },

  async down(queryInterface) {
    const indexes = await queryInterface.showIndex('quality_plan_lines')
    if (indexes.some((index) => index.name === INDEX_NAME)) {
      await queryInterface.removeIndex('quality_plan_lines', INDEX_NAME)
    }
    const columns = await queryInterface.describeTable('quality_plan_lines')
    if (columns.sequence_no) await queryInterface.removeColumn('quality_plan_lines', 'sequence_no')
  },
}
