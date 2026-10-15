'use strict'

// GENERATED FROM MODELS — apps/material-service/migrations/rejection_returns
// Source of truth: the model (see script header). Do not edit by hand.
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // Pre-existing database (adopted): table already there → record and stop
    const rows = await queryInterface.sequelize.query(
      "SELECT to_regclass('public.rejection_returns') AS t",
      { type: 'SELECT' }
    );
    if (rows[0].t) return;

    await queryInterface.createTable('rejection_returns', {
      id: {
        type: Sequelize.UUID,
        allowNull: false,
        primaryKey: true,
        defaultValue: Sequelize.UUIDV4,
      },
      rejection_no: {
        type: Sequelize.STRING(100),
        allowNull: false,
      },
      date: { type: Sequelize.DATEONLY },
      supplier_name: {
        type: Sequelize.STRING(200),
        allowNull: false,
      },
      order_number: { type: Sequelize.STRING(100) },
      dc_reference: { type: Sequelize.STRING(100) },
      part_number: {
        type: Sequelize.STRING(200),
        allowNull: false,
      },
      description: { type: Sequelize.STRING(500) },
      quantity_rejected: {
        type: Sequelize.DECIMAL(15, 4),
        allowNull: false,
      },
      reason: { type: Sequelize.STRING(500) },
      purchase_inward_line_id: { type: Sequelize.UUID },
      return_status: {
        type: Sequelize.STRING(50),
        defaultValue: "pending",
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
    await queryInterface.dropTable('rejection_returns');
  },
};
