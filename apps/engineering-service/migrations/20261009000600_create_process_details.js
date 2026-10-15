'use strict'

// GENERATED FROM MODELS — apps/engineering-service/migrations/process_details
// Source of truth: the model (see script header). Do not edit by hand.
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // Pre-existing database (adopted): table already there → record and stop
    const rows = await queryInterface.sequelize.query(
      "SELECT to_regclass('public.process_details') AS t",
      { type: 'SELECT' }
    );
    if (rows[0].t) return;

    await queryInterface.createTable('process_details', {
      id: {
        type: Sequelize.UUID,
        allowNull: false,
        primaryKey: true,
        defaultValue: Sequelize.UUIDV4,
      },
      product_id: {
        type: Sequelize.STRING(100),
        allowNull: false,
      },
      product_number: { type: Sequelize.STRING(100) },
      sequence_no: { type: Sequelize.INTEGER },
      operation_detail: {
        type: Sequelize.TEXT,
        allowNull: false,
      },
      description: { type: Sequelize.TEXT },
      revision: { type: Sequelize.STRING(50) },
      nc_program: { type: Sequelize.TEXT },
      nc_program_revision: { type: Sequelize.STRING(50) },
      fixture_used: { type: Sequelize.STRING(500) },
      fixture_ids: { type: Sequelize.JSON },
      tool_list: { type: Sequelize.TEXT },
      machine: { type: Sequelize.STRING(200) },
      alternate_machines: { type: Sequelize.JSON },
      tool_ids: { type: Sequelize.JSON },
      notes: { type: Sequelize.TEXT },
      operation_images: { type: Sequelize.JSON },
      program_number: { type: Sequelize.STRING(100) },
      setup_time: { type: Sequelize.STRING(50) },
      machine_time: { type: Sequelize.STRING(50) },
      is_final_inspection: {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: false,
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
      },
      updated_at: {
        type: Sequelize.DATE,
        allowNull: false,
      },
      deleted_at: { type: Sequelize.DATE }
    });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.dropTable('process_details');
  },
};
