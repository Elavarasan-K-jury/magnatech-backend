'use strict'

// GENERATED FROM MODELS — apps/production-service/migrations/route_card_lines
// Source of truth: the model (see script header). Do not edit by hand.
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // Pre-existing database (adopted): table already there → record and stop
    const rows = await queryInterface.sequelize.query(
      "SELECT to_regclass('public.route_card_lines') AS t",
      { type: 'SELECT' }
    );
    if (rows[0].t) return;

    await queryInterface.createTable('route_card_lines', {
      id: {
        type: Sequelize.UUID,
        allowNull: false,
        primaryKey: true,
        defaultValue: Sequelize.UUIDV4,
      },
      route_card_id: {
        type: Sequelize.UUID,
        allowNull: false,
      },
      sequence_no: {
        type: Sequelize.INTEGER,
        allowNull: false,
      },
      operation_detail: { type: Sequelize.STRING(500) },
      description: { type: Sequelize.TEXT },
      fixture_used: { type: Sequelize.STRING(500) },
      fixture_ids: { type: Sequelize.JSON },
      tool_list: { type: Sequelize.TEXT },
      machine_assigned: { type: Sequelize.STRING(200) },
      alternate_machines: { type: Sequelize.JSON },
      tool_ids: { type: Sequelize.JSON },
      setup_time: { type: Sequelize.STRING(50) },
      machine_time: { type: Sequelize.STRING(50) },
      nc_program: { type: Sequelize.TEXT },
      operation_images: { type: Sequelize.JSON },
      accepted_qty: { type: Sequelize.DECIMAL(15, 4) },
      rejected_qty: { type: Sequelize.DECIMAL(15, 4) },
      rejection_remarks: { type: Sequelize.TEXT },
      non_conforming_qty: { type: Sequelize.DECIMAL(15, 4) },
      non_conforming_remarks: { type: Sequelize.TEXT },
      status: {
        type: Sequelize.STRING(50),
        defaultValue: "Pending",
      },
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
    await queryInterface.dropTable('route_card_lines');
  },
};
