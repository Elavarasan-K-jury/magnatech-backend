'use strict'

const INDEX_NAME = 'incoming_inspections_purchase_inward_line_id'

module.exports = {
  async up(queryInterface, Sequelize) {
    const columns = await queryInterface.describeTable('incoming_inspections')
    if (!columns.unit) {
      await queryInterface.addColumn('incoming_inspections', 'unit', {
        type: Sequelize.STRING(50),
        allowNull: true,
      })
    }
    if (!columns.purchase_inward_id) {
      await queryInterface.addColumn('incoming_inspections', 'purchase_inward_id', {
        type: Sequelize.UUID,
        allowNull: true,
      })
    }
    if (!columns.purchase_inward_line_id) {
      await queryInterface.addColumn('incoming_inspections', 'purchase_inward_line_id', {
        type: Sequelize.UUID,
        allowNull: true,
      })
    }
    const indexes = await queryInterface.showIndex('incoming_inspections')
    if (!indexes.some((index) => index.name === INDEX_NAME)) {
      await queryInterface.addIndex('incoming_inspections', ['purchase_inward_line_id'], {
        name: INDEX_NAME,
      })
    }
  },

  async down(queryInterface) {
    const indexes = await queryInterface.showIndex('incoming_inspections')
    if (indexes.some((index) => index.name === INDEX_NAME)) {
      await queryInterface.removeIndex('incoming_inspections', INDEX_NAME)
    }
    const columns = await queryInterface.describeTable('incoming_inspections')
    if (columns.purchase_inward_line_id) await queryInterface.removeColumn('incoming_inspections', 'purchase_inward_line_id')
    if (columns.purchase_inward_id) await queryInterface.removeColumn('incoming_inspections', 'purchase_inward_id')
    if (columns.unit) await queryInterface.removeColumn('incoming_inspections', 'unit')
  },
}
