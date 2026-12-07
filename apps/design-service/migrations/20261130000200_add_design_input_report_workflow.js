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
        submitted_by: { type: Sequelize.STRING(200), allowNull: true },
        submitted_by_user_id: { type: Sequelize.UUID, allowNull: true },
        submitted_at: { type: Sequelize.DATE, allowNull: true },
        reviewed_by_role: { type: Sequelize.STRING(150), allowNull: true },
        reviewed_at: { type: Sequelize.DATE, allowNull: true },
        review_comments: { type: Sequelize.TEXT, allowNull: true },
        approved_by_role: { type: Sequelize.STRING(150), allowNull: true },
        approved_at: { type: Sequelize.DATE, allowNull: true },
        approval_comments: { type: Sequelize.TEXT, allowNull: true },
        reopened_by: { type: Sequelize.STRING(200), allowNull: true },
        reopened_by_user_id: { type: Sequelize.UUID, allowNull: true },
        reopened_at: { type: Sequelize.DATE, allowNull: true },
        reopen_comments: { type: Sequelize.TEXT, allowNull: true },
      }
      for (const [name, definition] of Object.entries(additions)) {
        if (!columns[name]) await queryInterface.addColumn('design_input_reports', name, definition)
      }

      await queryInterface.sequelize.query(`
        UPDATE design_input_reports
        SET
          status = CASE
            WHEN approved_by IS NOT NULL THEN 'Approved'
            WHEN reviewed_by IS NOT NULL THEN 'Pending Approval'
            WHEN status IN ('Draft', 'Under Review', 'Pending Approval', 'Approved', 'Rejected') THEN status
            ELSE 'Draft'
          END,
          reviewed_at = COALESCE(reviewed_at, review_date::timestamp),
          approved_at = COALESCE(approved_at, approved_date::timestamp)
      `)
    }

    const [{ t: actionTable }] = await queryInterface.sequelize.query(
      "SELECT to_regclass('public.design_input_report_actions') AS t",
      { type: 'SELECT' }
    )
    if (!actionTable) {
      await queryInterface.createTable('design_input_report_actions', {
        id: { type: Sequelize.UUID, allowNull: false, primaryKey: true, defaultValue: Sequelize.UUIDV4 },
        plant_id: { type: Sequelize.UUID, allowNull: false },
        report_id: {
          type: Sequelize.UUID,
          allowNull: false,
          references: { model: 'design_input_reports', key: 'id' },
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
      await queryInterface.addIndex('design_input_report_actions', ['report_id', 'created_at'], {
        name: 'design_input_report_actions_report_created',
      })
      await queryInterface.addIndex('design_input_report_actions', ['plant_id'], {
        name: 'design_input_report_actions_plant',
      })
    }
  },

  async down(queryInterface) {
    const [{ t: actionTable }] = await queryInterface.sequelize.query(
      "SELECT to_regclass('public.design_input_report_actions') AS t",
      { type: 'SELECT' }
    )
    if (actionTable) await queryInterface.dropTable('design_input_report_actions')

    const [{ t: inputTable }] = await queryInterface.sequelize.query(
      "SELECT to_regclass('public.design_input_reports') AS t",
      { type: 'SELECT' }
    )
    if (!inputTable) return
    const columns = await queryInterface.describeTable('design_input_reports')
    const removals = [
      'submitted_by', 'submitted_by_user_id', 'submitted_at',
      'reviewed_by_role', 'reviewed_at', 'review_comments',
      'approved_by_role', 'approved_at', 'approval_comments',
      'reopened_by', 'reopened_by_user_id', 'reopened_at', 'reopen_comments',
    ]
    for (const name of removals) {
      if (columns[name]) await queryInterface.removeColumn('design_input_reports', name)
    }
  },
}
