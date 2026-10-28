'use strict'

async function columnExists(queryInterface, table, column) {
  const rows = await queryInterface.sequelize.query(
    `SELECT 1 FROM information_schema.columns WHERE table_name = :table AND column_name = :column`,
    { replacements: { table, column }, type: 'SELECT' }
  )
  return Array.isArray(rows) && rows.length > 0
}

async function indexExists(queryInterface, name) {
  const rows = await queryInterface.sequelize.query(
    `SELECT 1 FROM pg_indexes WHERE indexname = :name`,
    { replacements: { name }, type: 'SELECT' }
  )
  return Array.isArray(rows) && rows.length > 0
}

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    if (!(await columnExists(queryInterface, 'permissions', 'feature'))) {
      await queryInterface.addColumn('permissions', 'feature', {
        type: Sequelize.STRING(100),
        allowNull: true,
      })
    }
    if (!(await columnExists(queryInterface, 'permissions', 'scope'))) {
      await queryInterface.addColumn('permissions', 'scope', {
        type: Sequelize.STRING(20),
        allowNull: false,
        defaultValue: 'feature',
      })
    }
    if (!(await columnExists(queryInterface, 'permissions', 'parent_id'))) {
      await queryInterface.addColumn('permissions', 'parent_id', {
        type: Sequelize.UUID,
        allowNull: true,
      })
    }
    if (!(await indexExists(queryInterface, 'permissions_parent_id'))) {
      await queryInterface.addIndex('permissions', ['parent_id'], { name: 'permissions_parent_id' })
    }
    if (!(await indexExists(queryInterface, 'permissions_scope'))) {
      await queryInterface.addIndex('permissions', ['scope'], { name: 'permissions_scope' })
    }
  },

  async down(queryInterface) {
    if (await indexExists(queryInterface, 'permissions_scope')) {
      await queryInterface.removeIndex('permissions', 'permissions_scope')
    }
    if (await indexExists(queryInterface, 'permissions_parent_id')) {
      await queryInterface.removeIndex('permissions', 'permissions_parent_id')
    }
    if (await columnExists(queryInterface, 'permissions', 'parent_id')) {
      await queryInterface.removeColumn('permissions', 'parent_id')
    }
    if (await columnExists(queryInterface, 'permissions', 'scope')) {
      await queryInterface.removeColumn('permissions', 'scope')
    }
    if (await columnExists(queryInterface, 'permissions', 'feature')) {
      await queryInterface.removeColumn('permissions', 'feature')
    }
  },
}
