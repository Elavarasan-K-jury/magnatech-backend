'use strict'

// GENERATED FROM MODELS — apps/quality-service/migrations/fg_credits
// Source of truth: the model (see script header). Do not edit by hand.
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // Pre-existing database (adopted): table already there → record and stop
    const rows = await queryInterface.sequelize.query(
      "SELECT to_regclass('public.fg_credits') AS t",
      { type: 'SELECT' }
    );
    if (rows[0].t) return;

    await queryInterface.createTable('fg_credits', {
      id: {
        type: Sequelize.UUID,
        allowNull: false,
        primaryKey: true,
        defaultValue: Sequelize.UUIDV4,
      },
      fg_credit_no: {
        type: Sequelize.STRING(100),
        allowNull: false,
      },
      date: { type: Sequelize.DATEONLY },
      final_inspection_id: { type: Sequelize.UUID },
      inspection_no: { type: Sequelize.STRING(100) },
      work_order_batch_number: { type: Sequelize.STRING(100) },
      work_order_id: { type: Sequelize.UUID },
      part_number: { type: Sequelize.STRING(100) },
      part_number_name: { type: Sequelize.STRING(200) },
      revision: { type: Sequelize.STRING(50) },
      customer_name: { type: Sequelize.STRING(200) },
      order_number: { type: Sequelize.STRING(100) },
      quantity_inspected: { type: Sequelize.INTEGER },
      quantity_accepted: { type: Sequelize.INTEGER },
      quantity_rejected: { type: Sequelize.INTEGER },
      quantity_credited: {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 0,
      },
      unit: { type: Sequelize.STRING(50) },
      result: { type: Sequelize.STRING(20) },
      inspected_by: { type: Sequelize.STRING(200) },
      status: {
        type: Sequelize.STRING(20),
        allowNull: false,
        defaultValue: "Credited",
      },
      invoice_id: { type: Sequelize.UUID },
      remarks: { type: Sequelize.TEXT },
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
    await queryInterface.dropTable('fg_credits');
  },
};
