'use strict'

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    const rows = await queryInterface.sequelize.query(
      "SELECT to_regclass('public.outsourcing_inwards') AS t",
      { type: 'SELECT' }
    )
    if (rows[0].t) return

    await queryInterface.createTable('outsourcing_inwards', {
      id: { type: Sequelize.UUID, allowNull: false, primaryKey: true, defaultValue: Sequelize.UUIDV4 },
      plant_id: { type: Sequelize.UUID, allowNull: false },
      outsourcing_order_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: 'outsourcing_orders', key: 'id' },
        onDelete: 'CASCADE',
        onUpdate: 'CASCADE',
      },
      supplier_id: { type: Sequelize.UUID },
      supplier_name: { type: Sequelize.STRING(500), allowNull: false },
      order_number: { type: Sequelize.STRING(100), allowNull: false },
      dc_reference: { type: Sequelize.STRING(100) },
      dc_date: { type: Sequelize.DATEONLY },
      status: { type: Sequelize.STRING(20), defaultValue: 'open' },
      notes: { type: Sequelize.TEXT },
      created_at: { type: Sequelize.DATE, allowNull: false },
      updated_at: { type: Sequelize.DATE, allowNull: false },
      deleted_at: { type: Sequelize.DATE },
    })

    await queryInterface.addIndex('outsourcing_inwards', ['outsourcing_order_id'], { name: 'outsourcing_inwards_order' })
    await queryInterface.addIndex('outsourcing_inwards', ['supplier_id'], { name: 'outsourcing_inwards_supplier' })
  },

  async down(queryInterface) {
    await queryInterface.dropTable('outsourcing_inwards')
  },
}
