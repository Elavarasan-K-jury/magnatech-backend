'use strict'

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    const columns = await queryInterface.describeTable('boms')
    if (!columns.status) {
      await queryInterface.addColumn('boms', 'status', {
        type: Sequelize.STRING(20),
        allowNull: false,
        defaultValue: 'Active',
      })
    }

    await queryInterface.sequelize.query(`
      WITH revision_totals AS (
        SELECT product_part_no, revision, MAX(created_at) AS latest
        FROM boms
        WHERE deleted_at IS NULL
        GROUP BY product_part_no, revision
      ),
      ranked AS (
        SELECT product_part_no, revision,
               ROW_NUMBER() OVER (
                 PARTITION BY product_part_no
                 ORDER BY latest DESC NULLS LAST
               ) AS rn
        FROM revision_totals
      )
      UPDATE boms b
      SET status = CASE WHEN r.rn = 1 THEN 'Active' ELSE 'Inactive' END
      FROM ranked r
      WHERE b.product_part_no IS NOT DISTINCT FROM r.product_part_no
        AND b.revision IS NOT DISTINCT FROM r.revision
        AND b.deleted_at IS NULL
    `)
  },

  async down(queryInterface) {
    const columns = await queryInterface.describeTable('boms')
    if (columns.status) {
      await queryInterface.removeColumn('boms', 'status')
    }
  },
}
