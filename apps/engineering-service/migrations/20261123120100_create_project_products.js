'use strict'

// Projects module: product assignments for a project.
// Standard sequelize-cli migration; safe on databases where sync already created the table.
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    const rows = await queryInterface.sequelize.query(
      "SELECT to_regclass('public.project_products') AS t",
      { type: 'SELECT' }
    )
    if (rows[0].t) return

    await queryInterface.createTable('project_products', {
      id: {
        type: Sequelize.UUID,
        allowNull: false,
        primaryKey: true,
        defaultValue: Sequelize.UUIDV4,
      },
      plant_id: {
        type: Sequelize.UUID,
        allowNull: false,
      },
      project_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: 'projects', key: 'id' },
        onDelete: 'CASCADE',
      },
      product_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: 'products', key: 'id' },
        onDelete: 'RESTRICT',
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
      },
      updated_at: {
        type: Sequelize.DATE,
        allowNull: false,
      },
    })

    await queryInterface.addIndex('project_products', ['project_id', 'product_id'], {
      name: 'project_products_project_product',
      unique: true,
    })
    await queryInterface.addIndex('project_products', ['product_id'], { name: 'project_products_product' })
    await queryInterface.addIndex('project_products', ['plant_id'], { name: 'project_products_plant' })
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.dropTable('project_products')
  },
}
