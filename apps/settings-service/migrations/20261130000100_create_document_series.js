'use strict'

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    const rows = await queryInterface.sequelize.query(
      "SELECT to_regclass('public.document_series') AS t",
      { type: 'SELECT' }
    )
    if (rows[0].t) return

    await queryInterface.createTable('document_series', {
      id: { type: Sequelize.UUID, allowNull: false, primaryKey: true, defaultValue: Sequelize.UUIDV4 },
      module_key: { type: Sequelize.STRING(120), allowNull: false },
      module_name: { type: Sequelize.STRING(200), allowNull: false },
      section: { type: Sequelize.STRING(50), allowNull: false },
      prefix: { type: Sequelize.STRING(60), allowNull: true },
      number: { type: Sequelize.STRING(30), allowNull: false },
      suffix: { type: Sequelize.STRING(60), allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false },
      updated_at: { type: Sequelize.DATE, allowNull: false },
      deleted_at: { type: Sequelize.DATE },
    })

    await queryInterface.addIndex('document_series', ['module_key'], {
      name: 'document_series_module_key',
      unique: true,
    })
  },

  async down(queryInterface) {
    await queryInterface.dropTable('document_series')
  },
}
