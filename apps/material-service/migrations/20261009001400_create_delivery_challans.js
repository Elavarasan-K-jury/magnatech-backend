'use strict'

// GENERATED FROM MODELS — apps/material-service/migrations/delivery_challans
// Source of truth: the model (see script header). Do not edit by hand.
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // Pre-existing database (adopted): table already there → record and stop
    const rows = await queryInterface.sequelize.query(
      "SELECT to_regclass('public.delivery_challans') AS t",
      { type: 'SELECT' }
    );
    if (rows[0].t) return;

    await queryInterface.createTable('delivery_challans', {
      id: {
        type: Sequelize.UUID,
        allowNull: false,
        primaryKey: true,
        defaultValue: Sequelize.UUIDV4,
      },
      dc_number: {
        type: Sequelize.STRING(100),
        allowNull: false,
      },
      direction: {
        type: Sequelize.STRING(20),
        allowNull: false,
      },
      customer_id: {
        type: Sequelize.UUID,
        references: { model: "customers", key: "id" },
        onDelete: "SET NULL",
        onUpdate: "CASCADE",
      },
      supplier_id: {
        type: Sequelize.UUID,
        references: { model: "suppliers", key: "id" },
        onDelete: "SET NULL",
        onUpdate: "CASCADE",
      },
      dc_date: { type: Sequelize.DATEONLY },
      dc_type: { type: Sequelize.STRING(100) },
      mode_of_dispatch: { type: Sequelize.STRING(100) },
      customer_reference: { type: Sequelize.STRING(500) },
      reference_date: { type: Sequelize.DATEONLY },
      general_comment: { type: Sequelize.TEXT },
      status: {
        type: Sequelize.STRING(20),
        defaultValue: "open",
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
    await queryInterface.dropTable('delivery_challans');
  },
};
