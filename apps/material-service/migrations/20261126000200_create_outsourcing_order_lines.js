'use strict'

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    const rows = await queryInterface.sequelize.query(
      "SELECT to_regclass('public.outsourcing_order_lines') AS t",
      { type: 'SELECT' }
    )
    if (rows[0].t) return

    await queryInterface.createTable('outsourcing_order_lines', {
      id: { type: Sequelize.UUID, allowNull: false, primaryKey: true, defaultValue: Sequelize.UUIDV4 },
      plant_id: { type: Sequelize.UUID, allowNull: false },
      outsourcing_order_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: 'outsourcing_orders', key: 'id' },
        onDelete: 'CASCADE',
        onUpdate: 'CASCADE',
      },
      product_id: { type: Sequelize.UUID, allowNull: false },
      product_no: { type: Sequelize.STRING(100) },
      product_name: { type: Sequelize.STRING(500) },
      sub_assembly_id: { type: Sequelize.UUID, allowNull: false },
      sub_assembly_code: { type: Sequelize.STRING(100) },
      sub_assembly_name: { type: Sequelize.STRING(500) },
      description: { type: Sequelize.TEXT },
      revision: { type: Sequelize.STRING(50) },
      quantity: { type: Sequelize.DECIMAL(15, 4), allowNull: false },
      unit: { type: Sequelize.STRING(50) },
      required_date: { type: Sequelize.DATEONLY },
      note: { type: Sequelize.TEXT },
      unit_price: { type: Sequelize.DECIMAL(15, 2) },
      discount: { type: Sequelize.DECIMAL(15, 2), defaultValue: 0 },
      taxable_amount: { type: Sequelize.DECIMAL(15, 2) },
      created_at: { type: Sequelize.DATE, allowNull: false },
      updated_at: { type: Sequelize.DATE, allowNull: false },
      deleted_at: { type: Sequelize.DATE },
    })

    await queryInterface.addIndex('outsourcing_order_lines', ['outsourcing_order_id'], { name: 'outsourcing_order_lines_order' })
    await queryInterface.addIndex('outsourcing_order_lines', ['sub_assembly_id'], { name: 'outsourcing_order_lines_sub_assembly' })
  },

  async down(queryInterface) {
    await queryInterface.dropTable('outsourcing_order_lines')
  },
}
