'use strict'

const INDEX_NAME = 'incoming_inspections_outsourcing_inward_line_id'

module.exports = {
  async up(queryInterface, Sequelize) {
    const columns = await queryInterface.describeTable('incoming_inspections')
    if (!columns.source_type) {
      await queryInterface.addColumn('incoming_inspections', 'source_type', {
        type: Sequelize.STRING(20),
        allowNull: false,
        defaultValue: 'purchase',
      })
    }
    if (!columns.outsourcing_inward_id) {
      await queryInterface.addColumn('incoming_inspections', 'outsourcing_inward_id', {
        type: Sequelize.UUID,
        allowNull: true,
      })
    }
    if (!columns.outsourcing_inward_line_id) {
      await queryInterface.addColumn('incoming_inspections', 'outsourcing_inward_line_id', {
        type: Sequelize.UUID,
        allowNull: true,
      })
    }
    const indexes = await queryInterface.showIndex('incoming_inspections')
    if (!indexes.some((index) => index.name === INDEX_NAME)) {
      await queryInterface.addIndex('incoming_inspections', ['outsourcing_inward_line_id'], {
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
    if (columns.outsourcing_inward_line_id) await queryInterface.removeColumn('incoming_inspections', 'outsourcing_inward_line_id')
    if (columns.outsourcing_inward_id) await queryInterface.removeColumn('incoming_inspections', 'outsourcing_inward_id')
    if (columns.source_type) await queryInterface.removeColumn('incoming_inspections', 'source_type')
  },
}
