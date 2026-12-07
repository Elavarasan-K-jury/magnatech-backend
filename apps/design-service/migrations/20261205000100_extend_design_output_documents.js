'use strict'

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    const [{ t: outputTable }] = await queryInterface.sequelize.query(
      "SELECT to_regclass('public.design_output_documents') AS t",
      { type: 'SELECT' }
    )

    if (outputTable) {
      const columns = await queryInterface.describeTable('design_output_documents')
      const additions = {
        customer_id: { type: Sequelize.STRING(100), allowNull: true },
        customer_name: { type: Sequelize.STRING(500), allowNull: true },
        customer_pn: { type: Sequelize.STRING(150), allowNull: true },
        mt_pn: { type: Sequelize.STRING(150), allowNull: true },
        standard: { type: Sequelize.STRING(100), allowNull: true, defaultValue: 'AS9100 Rev D' },
        logo_url: { type: Sequelize.TEXT, allowNull: true },
        summary: { type: Sequelize.TEXT, allowNull: true },
        submitted_by: { type: Sequelize.STRING(200), allowNull: true },
        submitted_by_user_id: { type: Sequelize.UUID, allowNull: true },
        submitted_at: { type: Sequelize.DATE, allowNull: true },
        prepared_by_user_id: { type: Sequelize.UUID, allowNull: true },
        prepared_by_designation: { type: Sequelize.STRING(150), allowNull: true },
        reviewed_by: { type: Sequelize.STRING(200), allowNull: true },
        reviewed_by_user_id: { type: Sequelize.UUID, allowNull: true },
        reviewed_by_designation: { type: Sequelize.STRING(150), allowNull: true },
        reviewed_by_role: { type: Sequelize.STRING(150), allowNull: true },
        reviewed_at: { type: Sequelize.DATE, allowNull: true },
        review_comments: { type: Sequelize.TEXT, allowNull: true },
        review_date: { type: Sequelize.DATEONLY, allowNull: true },
        approved_by_user_id: { type: Sequelize.UUID, allowNull: true },
        approved_by_designation: { type: Sequelize.STRING(150), allowNull: true },
        approved_by_role: { type: Sequelize.STRING(150), allowNull: true },
        approved_at: { type: Sequelize.DATE, allowNull: true },
        approval_comments: { type: Sequelize.TEXT, allowNull: true },
        approved_date: { type: Sequelize.DATEONLY, allowNull: true },
        reopened_by: { type: Sequelize.STRING(200), allowNull: true },
        reopened_by_user_id: { type: Sequelize.UUID, allowNull: true },
        reopened_at: { type: Sequelize.DATE, allowNull: true },
        reopen_comments: { type: Sequelize.TEXT, allowNull: true },
      }
      for (const [name, definition] of Object.entries(additions)) {
        if (!columns[name]) await queryInterface.addColumn('design_output_documents', name, definition)
      }

      await queryInterface.sequelize.query(`
        UPDATE design_output_documents
        SET reviewed_by = COALESCE(reviewed_by, checked_by),
            reviewed_at = COALESCE(reviewed_at, review_date::timestamp),
            approved_at = COALESCE(approved_at, approved_date::timestamp)
      `)
    }

    const [{ t: rowTable }] = await queryInterface.sequelize.query(
      "SELECT to_regclass('public.design_output_document_rows') AS t",
      { type: 'SELECT' }
    )
    if (!rowTable) {
      await queryInterface.createTable('design_output_document_rows', {
        id: { type: Sequelize.UUID, allowNull: false, primaryKey: true, defaultValue: Sequelize.UUIDV4 },
        plant_id: { type: Sequelize.UUID, allowNull: false },
        document_id: {
          type: Sequelize.UUID,
          allowNull: false,
          references: { model: 'design_output_documents', key: 'id' },
          onDelete: 'CASCADE',
        },
        sl_no: { type: Sequelize.STRING(20), allowNull: true },
        sort_order: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 0 },
        module_key: { type: Sequelize.STRING(100), allowNull: true },
        document_title: { type: Sequelize.STRING(250), allowNull: false },
        document_no: { type: Sequelize.STRING(150), allowNull: true },
        revision: { type: Sequelize.STRING(50), allowNull: true },
        document_date: { type: Sequelize.DATEONLY, allowNull: true },
        remarks: { type: Sequelize.TEXT, allowNull: true },
        created_at: { type: Sequelize.DATE, allowNull: false },
        updated_at: { type: Sequelize.DATE, allowNull: false },
      })
      await queryInterface.addIndex('design_output_document_rows', ['document_id', 'sort_order'], {
        name: 'design_output_document_rows_document_order',
      })
      await queryInterface.addIndex('design_output_document_rows', ['plant_id'], {
        name: 'design_output_document_rows_plant',
      })
    }

    const [{ t: actionTable }] = await queryInterface.sequelize.query(
      "SELECT to_regclass('public.design_output_document_actions') AS t",
      { type: 'SELECT' }
    )
    if (!actionTable) {
      await queryInterface.createTable('design_output_document_actions', {
        id: { type: Sequelize.UUID, allowNull: false, primaryKey: true, defaultValue: Sequelize.UUIDV4 },
        plant_id: { type: Sequelize.UUID, allowNull: false },
        document_id: {
          type: Sequelize.UUID,
          allowNull: false,
          references: { model: 'design_output_documents', key: 'id' },
          onDelete: 'CASCADE',
        },
        action: { type: Sequelize.STRING(30), allowNull: false },
        from_status: { type: Sequelize.STRING(30), allowNull: true },
        to_status: { type: Sequelize.STRING(30), allowNull: true },
        user_id: { type: Sequelize.UUID, allowNull: true },
        user_name: { type: Sequelize.STRING(200), allowNull: true },
        user_role: { type: Sequelize.STRING(150), allowNull: true },
        comments: { type: Sequelize.TEXT, allowNull: true },
        created_at: { type: Sequelize.DATE, allowNull: false },
        updated_at: { type: Sequelize.DATE, allowNull: false },
      })
      await queryInterface.addIndex('design_output_document_actions', ['document_id', 'created_at'], {
        name: 'design_output_document_actions_document_created',
      })
      await queryInterface.addIndex('design_output_document_actions', ['plant_id'], {
        name: 'design_output_document_actions_plant',
      })
    }
  },

  async down(queryInterface) {
    const [{ t: actionTable }] = await queryInterface.sequelize.query(
      "SELECT to_regclass('public.design_output_document_actions') AS t",
      { type: 'SELECT' }
    )
    if (actionTable) await queryInterface.dropTable('design_output_document_actions')

    const [{ t: rowTable }] = await queryInterface.sequelize.query(
      "SELECT to_regclass('public.design_output_document_rows') AS t",
      { type: 'SELECT' }
    )
    if (rowTable) await queryInterface.dropTable('design_output_document_rows')

    const [{ t: outputTable }] = await queryInterface.sequelize.query(
      "SELECT to_regclass('public.design_output_documents') AS t",
      { type: 'SELECT' }
    )
    if (!outputTable) return
    const columns = await queryInterface.describeTable('design_output_documents')
    const removals = [
      'customer_id', 'customer_name', 'customer_pn', 'mt_pn', 'standard', 'logo_url', 'summary',
      'submitted_by', 'submitted_by_user_id', 'submitted_at',
      'prepared_by_user_id', 'prepared_by_designation',
      'reviewed_by', 'reviewed_by_user_id', 'reviewed_by_designation', 'reviewed_by_role',
      'reviewed_at', 'review_comments', 'review_date',
      'approved_by_user_id', 'approved_by_designation', 'approved_by_role',
      'approved_at', 'approval_comments', 'approved_date',
      'reopened_by', 'reopened_by_user_id', 'reopened_at', 'reopen_comments',
    ]
    for (const name of removals) {
      if (columns[name]) await queryInterface.removeColumn('design_output_documents', name)
    }
  },
}
