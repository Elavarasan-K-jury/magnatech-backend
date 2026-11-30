'use strict'

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    const [{ t: inputTable }] = await queryInterface.sequelize.query(
      "SELECT to_regclass('public.design_input_reports') AS t",
      { type: 'SELECT' }
    )
    if (!inputTable) {
      await queryInterface.createTable('design_input_reports', {
        id: { type: Sequelize.UUID, allowNull: false, primaryKey: true, defaultValue: Sequelize.UUIDV4 },
        plant_id: { type: Sequelize.UUID, allowNull: false },
        report_no: { type: Sequelize.STRING(100), allowNull: false },
        report_date: { type: Sequelize.DATEONLY, allowNull: true },
        project_id: { type: Sequelize.UUID, allowNull: true },
        project_name: { type: Sequelize.STRING(200), allowNull: true },
        product_id: { type: Sequelize.UUID, allowNull: true },
        product_no: { type: Sequelize.STRING(100), allowNull: true },
        product_name: { type: Sequelize.STRING(200), allowNull: true },
        customer_name: { type: Sequelize.STRING(500), allowNull: true },
        design_stage: { type: Sequelize.STRING(100), allowNull: true },
        input_source: { type: Sequelize.STRING(100), allowNull: true },
        requirement_title: { type: Sequelize.STRING(200), allowNull: true },
        requirement_details: { type: Sequelize.TEXT, allowNull: true },
        acceptance_criteria: { type: Sequelize.TEXT, allowNull: true },
        status: { type: Sequelize.STRING(30), allowNull: false, defaultValue: 'Draft' },
        prepared_by: { type: Sequelize.STRING(200), allowNull: true },
        reviewed_by: { type: Sequelize.STRING(200), allowNull: true },
        approved_by: { type: Sequelize.STRING(200), allowNull: true },
        review_date: { type: Sequelize.DATEONLY, allowNull: true },
        remarks: { type: Sequelize.TEXT, allowNull: true },
        created_at: { type: Sequelize.DATE, allowNull: false },
        updated_at: { type: Sequelize.DATE, allowNull: false },
        deleted_at: { type: Sequelize.DATE, allowNull: true },
      })
      await queryInterface.addIndex('design_input_reports', ['plant_id', 'report_no'], { name: 'design_input_reports_plant_report_no' })
      await queryInterface.addIndex('design_input_reports', ['plant_id', 'status'], { name: 'design_input_reports_plant_status' })
    }

    const [{ t: planTable }] = await queryInterface.sequelize.query(
      "SELECT to_regclass('public.design_plan_reviews') AS t",
      { type: 'SELECT' }
    )
    if (!planTable) {
      await queryInterface.createTable('design_plan_reviews', {
        id: { type: Sequelize.UUID, allowNull: false, primaryKey: true, defaultValue: Sequelize.UUIDV4 },
        plant_id: { type: Sequelize.UUID, allowNull: false },
        review_no: { type: Sequelize.STRING(100), allowNull: false },
        review_date: { type: Sequelize.DATEONLY, allowNull: true },
        plan_reference: { type: Sequelize.STRING(150), allowNull: true },
        project_id: { type: Sequelize.UUID, allowNull: true },
        project_name: { type: Sequelize.STRING(200), allowNull: true },
        product_id: { type: Sequelize.UUID, allowNull: true },
        product_no: { type: Sequelize.STRING(100), allowNull: true },
        product_name: { type: Sequelize.STRING(200), allowNull: true },
        design_stage: { type: Sequelize.STRING(100), allowNull: true },
        planned_activities: { type: Sequelize.TEXT, allowNull: true },
        review_agenda: { type: Sequelize.TEXT, allowNull: true },
        participants: { type: Sequelize.TEXT, allowNull: true },
        review_findings: { type: Sequelize.TEXT, allowNull: true },
        decisions: { type: Sequelize.TEXT, allowNull: true },
        action_items: { type: Sequelize.TEXT, allowNull: true },
        next_review_date: { type: Sequelize.DATEONLY, allowNull: true },
        status: { type: Sequelize.STRING(30), allowNull: false, defaultValue: 'Planned' },
        prepared_by: { type: Sequelize.STRING(200), allowNull: true },
        reviewed_by: { type: Sequelize.STRING(200), allowNull: true },
        approved_by: { type: Sequelize.STRING(200), allowNull: true },
        remarks: { type: Sequelize.TEXT, allowNull: true },
        created_at: { type: Sequelize.DATE, allowNull: false },
        updated_at: { type: Sequelize.DATE, allowNull: false },
        deleted_at: { type: Sequelize.DATE, allowNull: true },
      })
      await queryInterface.addIndex('design_plan_reviews', ['plant_id', 'review_no'], { name: 'design_plan_reviews_plant_review_no' })
      await queryInterface.addIndex('design_plan_reviews', ['plant_id', 'status'], { name: 'design_plan_reviews_plant_status' })
    }

    const [{ t: outputTable }] = await queryInterface.sequelize.query(
      "SELECT to_regclass('public.design_output_documents') AS t",
      { type: 'SELECT' }
    )
    if (!outputTable) {
      await queryInterface.createTable('design_output_documents', {
        id: { type: Sequelize.UUID, allowNull: false, primaryKey: true, defaultValue: Sequelize.UUIDV4 },
        plant_id: { type: Sequelize.UUID, allowNull: false },
        document_no: { type: Sequelize.STRING(100), allowNull: false },
        document_title: { type: Sequelize.STRING(250), allowNull: false },
        document_type: { type: Sequelize.STRING(100), allowNull: true },
        project_id: { type: Sequelize.UUID, allowNull: true },
        project_name: { type: Sequelize.STRING(200), allowNull: true },
        product_id: { type: Sequelize.UUID, allowNull: true },
        product_no: { type: Sequelize.STRING(100), allowNull: true },
        product_name: { type: Sequelize.STRING(200), allowNull: true },
        revision: { type: Sequelize.STRING(50), allowNull: true },
        issue_date: { type: Sequelize.DATEONLY, allowNull: true },
        status: { type: Sequelize.STRING(30), allowNull: false, defaultValue: 'Draft' },
        prepared_by: { type: Sequelize.STRING(200), allowNull: true },
        checked_by: { type: Sequelize.STRING(200), allowNull: true },
        approved_by: { type: Sequelize.STRING(200), allowNull: true },
        file_url: { type: Sequelize.TEXT, allowNull: true },
        file_name: { type: Sequelize.STRING(255), allowNull: true },
        description: { type: Sequelize.TEXT, allowNull: true },
        remarks: { type: Sequelize.TEXT, allowNull: true },
        created_at: { type: Sequelize.DATE, allowNull: false },
        updated_at: { type: Sequelize.DATE, allowNull: false },
        deleted_at: { type: Sequelize.DATE, allowNull: true },
      })
      await queryInterface.addIndex('design_output_documents', ['plant_id', 'document_no'], { name: 'design_output_documents_plant_document_no' })
      await queryInterface.addIndex('design_output_documents', ['plant_id', 'status'], { name: 'design_output_documents_plant_status' })
    }
  },

  async down(queryInterface) {
    await queryInterface.dropTable('design_output_documents')
    await queryInterface.dropTable('design_plan_reviews')
    await queryInterface.dropTable('design_input_reports')
  },
}
