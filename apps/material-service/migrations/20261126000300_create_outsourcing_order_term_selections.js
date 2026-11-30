'use strict'

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    const rows = await queryInterface.sequelize.query(
      "SELECT to_regclass('public.outsourcing_order_term_selections') AS t",
      { type: 'SELECT' }
    )
    if (rows[0].t) return

    await queryInterface.createTable('outsourcing_order_term_selections', {
      id: { type: Sequelize.UUID, allowNull: false, primaryKey: true, defaultValue: Sequelize.UUIDV4 },
      plant_id: { type: Sequelize.UUID, allowNull: false },
      outsourcing_order_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: 'outsourcing_orders', key: 'id' },
        onDelete: 'CASCADE',
        onUpdate: 'CASCADE',
      },
      term_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: 'purchase_order_terms', key: 'id' },
        onDelete: 'CASCADE',
        onUpdate: 'CASCADE',
      },
      is_checked: { type: Sequelize.BOOLEAN, defaultValue: true },
      created_at: { type: Sequelize.DATE, allowNull: false },
      deleted_at: { type: Sequelize.DATE },
    })

    await queryInterface.addIndex('outsourcing_order_term_selections', ['outsourcing_order_id'], { name: 'outsourcing_term_selections_order' })
    await queryInterface.addIndex('outsourcing_order_term_selections', ['term_id'], { name: 'outsourcing_term_selections_term' })
  },

  async down(queryInterface) {
    await queryInterface.dropTable('outsourcing_order_term_selections')
  },
}
