'use strict'

// GENERATED FROM MODELS — apps/quality-service/migrations/inprocess_inspections
// Source of truth: the model (see script header). Do not edit by hand.
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // Pre-existing database (adopted): table already there → record and stop
    const rows = await queryInterface.sequelize.query(
      "SELECT to_regclass('public.inprocess_inspections') AS t",
      { type: 'SELECT' }
    );
    if (rows[0].t) return;

    await queryInterface.createTable('inprocess_inspections', {
      id: {
        type: Sequelize.UUID,
        allowNull: false,
        primaryKey: true,
        defaultValue: Sequelize.UUIDV4,
      },
      inspection_no: {
        type: Sequelize.STRING,
        allowNull: false,
      },
      date: { type: Sequelize.DATEONLY },
      route_card_no: { type: Sequelize.STRING },
      operation_detail: { type: Sequelize.STRING },
      part_number: { type: Sequelize.STRING },
      qp_ref: { type: Sequelize.STRING },
      batch_id: { type: Sequelize.STRING },
      batch_number: { type: Sequelize.STRING },
      work_order_id: { type: Sequelize.UUID },
      quantity_checked: {
        type: Sequelize.DECIMAL,
        allowNull: false,
      },
      quantity_accepted: { type: Sequelize.DECIMAL },
      quantity_rejected: { type: Sequelize.DECIMAL },
      rejection_reason: { type: Sequelize.STRING },
      inspected_by: { type: Sequelize.STRING },
      customer_name: { type: Sequelize.STRING },
      order_number: { type: Sequelize.STRING },
      result: {
        type: Sequelize.STRING,
        allowNull: false,
      },
      revision: { type: Sequelize.STRING(50) },
      status: {
        type: Sequelize.STRING,
        allowNull: false,
        defaultValue: "Draft",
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
    await queryInterface.dropTable('inprocess_inspections');
  },
};
