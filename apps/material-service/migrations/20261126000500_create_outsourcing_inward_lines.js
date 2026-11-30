'use strict'

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    const rows = await queryInterface.sequelize.query(
      "SELECT to_regclass('public.outsourcing_inward_lines') AS t",
      { type: 'SELECT' }
    )
    if (rows[0].t) return

    await queryInterface.createTable('outsourcing_inward_lines', {
      id: { type: Sequelize.UUID, allowNull: false, primaryKey: true, defaultValue: Sequelize.UUIDV4 },
      plant_id: { type: Sequelize.UUID, allowNull: false },
      outsourcing_inward_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: 'outsourcing_inwards', key: 'id' },
        onDelete: 'CASCADE',
        onUpdate: 'CASCADE',
      },
      outsourcing_order_line_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: 'outsourcing_order_lines', key: 'id' },
        onDelete: 'CASCADE',
        onUpdate: 'CASCADE',
      },
      product_id: { type: Sequelize.UUID },
      product_no: { type: Sequelize.STRING(100) },
      product_name: { type: Sequelize.STRING(500) },
      sub_assembly_id: { type: Sequelize.UUID },
      sub_assembly_code: { type: Sequelize.STRING(100) },
      sub_assembly_name: { type: Sequelize.STRING(500) },
      description: { type: Sequelize.TEXT },
      revision: { type: Sequelize.STRING(50) },
      quantity_ordered: { type: Sequelize.DECIMAL(15, 4) },
      quantity_received: { type: Sequelize.DECIMAL(15, 4), allowNull: false },
      unit: { type: Sequelize.STRING(50) },
      required_date: { type: Sequelize.DATEONLY },
      inspection_status: { type: Sequelize.STRING(20), allowNull: false, defaultValue: 'pending' },
      quantity_accepted: { type: Sequelize.DECIMAL(15, 4) },
      quantity_rejected: { type: Sequelize.DECIMAL(15, 4) },
      rejection_reason: { type: Sequelize.STRING(500) },
      inspected_by: { type: Sequelize.STRING(100) },
      inspected_at: { type: Sequelize.DATE },
      created_at: { type: Sequelize.DATE, allowNull: false },
      updated_at: { type: Sequelize.DATE, allowNull: false },
      deleted_at: { type: Sequelize.DATE },
    })

    await queryInterface.addIndex('outsourcing_inward_lines', ['outsourcing_inward_id'], { name: 'outsourcing_inward_lines_inward' })
    await queryInterface.addIndex('outsourcing_inward_lines', ['outsourcing_order_line_id'], { name: 'outsourcing_inward_lines_order_line' })
  },

  async down(queryInterface) {
    await queryInterface.dropTable('outsourcing_inward_lines')
  },
}
