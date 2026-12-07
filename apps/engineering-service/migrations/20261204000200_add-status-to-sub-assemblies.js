'use strict'

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    const columns = await queryInterface.describeTable('sub_assemblies')
    if (!columns.status) {
      await queryInterface.addColumn('sub_assemblies', 'status', {
        type: Sequelize.STRING(20),
        allowNull: false,
        defaultValue: 'Active',
      })
    }

    await queryInterface.sequelize.query(`
      WITH ranked AS (
        SELECT id,
               ROW_NUMBER() OVER (
                 PARTITION BY product_id, code
                 ORDER BY created_at DESC NULLS LAST
               ) AS rn
        FROM sub_assemblies
        WHERE deleted_at IS NULL
      )
      UPDATE sub_assemblies s
      SET status = CASE WHEN r.rn = 1 THEN 'Active' ELSE 'Inactive' END
      FROM ranked r
      WHERE s.id = r.id
    `)
  },

  async down(queryInterface) {
    const columns = await queryInterface.describeTable('sub_assemblies')
    if (columns.status) {
      await queryInterface.removeColumn('sub_assemblies', 'status')
    }
  },
}
