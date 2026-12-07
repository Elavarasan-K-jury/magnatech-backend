'use strict'

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    const [{ t: planTable }] = await queryInterface.sequelize.query(
      "SELECT to_regclass('public.design_plan_reviews') AS t",
      { type: 'SELECT' }
    )
    if (!planTable) return

    const columns = await queryInterface.describeTable('design_plan_reviews')
    const additions = {
      customer_id: { type: Sequelize.STRING(100), allowNull: true },
      customer_name: { type: Sequelize.STRING(500), allowNull: true },
      customer_pn: { type: Sequelize.STRING(150), allowNull: true },
      mt_pn: { type: Sequelize.STRING(150), allowNull: true },
      revision: { type: Sequelize.STRING(50), allowNull: true },
      revision_date: { type: Sequelize.DATEONLY, allowNull: true },
      standard: { type: Sequelize.STRING(100), allowNull: true, defaultValue: 'AS9100 Rev D' },
      logo_url: { type: Sequelize.TEXT, allowNull: true },
      submitted_by: { type: Sequelize.STRING(200), allowNull: true },
      submitted_by_user_id: { type: Sequelize.UUID, allowNull: true },
      submitted_at: { type: Sequelize.DATE, allowNull: true },
      prepared_by_user_id: { type: Sequelize.UUID, allowNull: true },
      prepared_by_designation: { type: Sequelize.STRING(150), allowNull: true },
      reviewed_by_user_id: { type: Sequelize.UUID, allowNull: true },
      reviewed_by_designation: { type: Sequelize.STRING(150), allowNull: true },
      reviewed_by_role: { type: Sequelize.STRING(150), allowNull: true },
      reviewed_at: { type: Sequelize.DATE, allowNull: true },
      review_comments: { type: Sequelize.TEXT, allowNull: true },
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
      if (!columns[name]) await queryInterface.addColumn('design_plan_reviews', name, definition)
    }

    await queryInterface.changeColumn('design_plan_reviews', 'status', {
      type: Sequelize.STRING(30),
      allowNull: false,
      defaultValue: 'Draft',
    })

    const [{ t: rowTable }] = await queryInterface.sequelize.query(
      "SELECT to_regclass('public.design_plan_review_rows') AS t",
      { type: 'SELECT' }
    )
    if (!rowTable) {
      await queryInterface.createTable('design_plan_review_rows', {
        id: { type: Sequelize.UUID, allowNull: false, primaryKey: true, defaultValue: Sequelize.UUIDV4 },
        plant_id: { type: Sequelize.UUID, allowNull: false },
        review_id: {
          type: Sequelize.UUID,
          allowNull: false,
          references: { model: 'design_plan_reviews', key: 'id' },
          onDelete: 'CASCADE',
        },
        section: { type: Sequelize.STRING(30), allowNull: false },
        sl_no: { type: Sequelize.STRING(20), allowNull: true },
        sort_order: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 0 },
        data: { type: Sequelize.JSONB, allowNull: false, defaultValue: {} },
        created_at: { type: Sequelize.DATE, allowNull: false },
        updated_at: { type: Sequelize.DATE, allowNull: false },
      })
      await queryInterface.addIndex('design_plan_review_rows', ['review_id', 'section', 'sort_order'], {
        name: 'design_plan_review_rows_review_section_order',
      })
      await queryInterface.addIndex('design_plan_review_rows', ['plant_id'], {
        name: 'design_plan_review_rows_plant',
      })
    }

    const [{ t: actionTable }] = await queryInterface.sequelize.query(
      "SELECT to_regclass('public.design_plan_review_actions') AS t",
      { type: 'SELECT' }
    )
    if (!actionTable) {
      await queryInterface.createTable('design_plan_review_actions', {
        id: { type: Sequelize.UUID, allowNull: false, primaryKey: true, defaultValue: Sequelize.UUIDV4 },
        plant_id: { type: Sequelize.UUID, allowNull: false },
        review_id: {
          type: Sequelize.UUID,
          allowNull: false,
          references: { model: 'design_plan_reviews', key: 'id' },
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
      await queryInterface.addIndex('design_plan_review_actions', ['review_id', 'created_at'], {
        name: 'design_plan_review_actions_review_created',
      })
      await queryInterface.addIndex('design_plan_review_actions', ['plant_id'], {
        name: 'design_plan_review_actions_plant',
      })
    }
  },

  async down(queryInterface) {
    const [{ t: actionTable }] = await queryInterface.sequelize.query(
      "SELECT to_regclass('public.design_plan_review_actions') AS t",
      { type: 'SELECT' }
    )
    if (actionTable) await queryInterface.dropTable('design_plan_review_actions')

    const [{ t: rowTable }] = await queryInterface.sequelize.query(
      "SELECT to_regclass('public.design_plan_review_rows') AS t",
      { type: 'SELECT' }
    )
    if (rowTable) await queryInterface.dropTable('design_plan_review_rows')

    const [{ t: planTable }] = await queryInterface.sequelize.query(
      "SELECT to_regclass('public.design_plan_reviews') AS t",
      { type: 'SELECT' }
    )
    if (!planTable) return
    const columns = await queryInterface.describeTable('design_plan_reviews')
    const removals = [
      'customer_id', 'customer_name', 'customer_pn', 'mt_pn', 'revision', 'revision_date',
      'standard', 'logo_url', 'submitted_by', 'submitted_by_user_id', 'submitted_at',
      'prepared_by_user_id', 'prepared_by_designation',
      'reviewed_by_user_id', 'reviewed_by_designation', 'reviewed_by_role', 'reviewed_at', 'review_comments',
      'approved_by_user_id', 'approved_by_designation', 'approved_by_role', 'approved_at', 'approval_comments', 'approved_date',
      'reopened_by', 'reopened_by_user_id', 'reopened_at', 'reopen_comments',
    ]
    for (const name of removals) {
      if (columns[name]) await queryInterface.removeColumn('design_plan_reviews', name)
    }
    await queryInterface.changeColumn('design_plan_reviews', 'status', {
      type: Sequelize.STRING(30),
      allowNull: false,
      defaultValue: 'Planned',
    })
  },
}
