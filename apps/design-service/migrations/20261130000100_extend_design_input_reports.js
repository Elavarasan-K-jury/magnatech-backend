'use strict'

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    const [{ t: inputTable }] = await queryInterface.sequelize.query(
      "SELECT to_regclass('public.design_input_reports') AS t",
      { type: 'SELECT' }
    )
    if (inputTable) {
      const columns = await queryInterface.describeTable('design_input_reports')
      const additions = {
        customer_id: { type: Sequelize.STRING(100), allowNull: true },
        customer_pn: { type: Sequelize.STRING(150), allowNull: true },
        mt_pn: { type: Sequelize.STRING(150), allowNull: true },
        revision: { type: Sequelize.STRING(50), allowNull: true },
        revision_date: { type: Sequelize.DATEONLY, allowNull: true },
        standard: { type: Sequelize.STRING(100), allowNull: true, defaultValue: 'AS9100 Rev D' },
        logo_url: { type: Sequelize.TEXT, allowNull: true },
        summary: { type: Sequelize.TEXT, allowNull: true },
        prepared_by_user_id: { type: Sequelize.UUID, allowNull: true },
        prepared_by_designation: { type: Sequelize.STRING(150), allowNull: true },
        reviewed_by_user_id: { type: Sequelize.UUID, allowNull: true },
        reviewed_by_designation: { type: Sequelize.STRING(150), allowNull: true },
        approved_by_user_id: { type: Sequelize.UUID, allowNull: true },
        approved_by_designation: { type: Sequelize.STRING(150), allowNull: true },
        approved_date: { type: Sequelize.DATEONLY, allowNull: true },
      }
      for (const [name, definition] of Object.entries(additions)) {
        if (!columns[name]) await queryInterface.addColumn('design_input_reports', name, definition)
      }
    }

    const [{ t: rowTable }] = await queryInterface.sequelize.query(
      "SELECT to_regclass('public.design_input_report_rows') AS t",
      { type: 'SELECT' }
    )
    if (!rowTable) {
      await queryInterface.createTable('design_input_report_rows', {
        id: { type: Sequelize.UUID, allowNull: false, primaryKey: true, defaultValue: Sequelize.UUIDV4 },
        plant_id: { type: Sequelize.UUID, allowNull: false },
        report_id: {
          type: Sequelize.UUID,
          allowNull: false,
          references: { model: 'design_input_reports', key: 'id' },
          onDelete: 'CASCADE',
        },
        section: { type: Sequelize.STRING(30), allowNull: false },
        sl_no: { type: Sequelize.STRING(20), allowNull: true },
        sort_order: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 0 },
        data: { type: Sequelize.JSONB, allowNull: false, defaultValue: {} },
        created_at: { type: Sequelize.DATE, allowNull: false },
        updated_at: { type: Sequelize.DATE, allowNull: false },
      })
      await queryInterface.addIndex('design_input_report_rows', ['report_id', 'section', 'sort_order'], {
        name: 'design_input_report_rows_report_section_order',
      })
      await queryInterface.addIndex('design_input_report_rows', ['plant_id'], {
        name: 'design_input_report_rows_plant',
      })
    }
  },

  async down(queryInterface) {
    await queryInterface.dropTable('design_input_report_rows')
    const columns = await queryInterface.describeTable('design_input_reports')
    const removals = [
      'customer_id', 'customer_pn', 'mt_pn', 'revision', 'revision_date', 'standard',
      'logo_url', 'summary', 'prepared_by_user_id', 'prepared_by_designation',
      'reviewed_by_user_id', 'reviewed_by_designation', 'approved_by_user_id',
      'approved_by_designation', 'approved_date',
    ]
    for (const name of removals) {
      if (columns[name]) await queryInterface.removeColumn('design_input_reports', name)
    }
  },
}
