'use strict'

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    const rows = await queryInterface.sequelize.query(
      "SELECT to_regclass('public.outsourcing_order_line_materials') AS t",
      { type: 'SELECT' }
    )
    if (rows[0].t) return

    await queryInterface.createTable('outsourcing_order_line_materials', {
      id: { type: Sequelize.UUID, allowNull: false, primaryKey: true, defaultValue: Sequelize.UUIDV4 },
      plant_id: { type: Sequelize.UUID, allowNull: false },
      outsourcing_order_line_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: 'outsourcing_order_lines', key: 'id' },
        onDelete: 'CASCADE',
        onUpdate: 'CASCADE',
      },
      part_id: { type: Sequelize.UUID },
      part_no: { type: Sequelize.STRING(100), allowNull: false },
      part_name: { type: Sequelize.STRING(500) },
      revision: { type: Sequelize.STRING(50) },
      make: { type: Sequelize.JSON },
      quantity_required: { type: Sequelize.DECIMAL(15, 4), allowNull: false },
      unit: { type: Sequelize.STRING(50), allowNull: false },
      sequence_no: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 0 },
      created_at: { type: Sequelize.DATE, allowNull: false },
      updated_at: { type: Sequelize.DATE, allowNull: false },
      deleted_at: { type: Sequelize.DATE },
    })

    await queryInterface.addIndex('outsourcing_order_line_materials', ['outsourcing_order_line_id'], { name: 'outsourcing_order_line_materials_line' })
    await queryInterface.addIndex('outsourcing_order_line_materials', ['part_id'], { name: 'outsourcing_order_line_materials_part' })
  },

  async down(queryInterface) {
    await queryInterface.dropTable('outsourcing_order_line_materials')
  },
}
