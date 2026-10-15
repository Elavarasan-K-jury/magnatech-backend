'use strict'

// GENERATED FROM MODELS — apps/sales-service/migrations/quotations
// Source of truth: the model (see script header). Do not edit by hand.
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // Pre-existing database (adopted): table already there → record and stop
    const rows = await queryInterface.sequelize.query(
      "SELECT to_regclass('public.quotations') AS t",
      { type: 'SELECT' }
    );
    if (rows[0].t) return;

    await queryInterface.createTable('quotations', {
      id: {
        type: Sequelize.UUID,
        allowNull: false,
        primaryKey: true,
        defaultValue: Sequelize.UUIDV4,
      },
      quotation_reference: {
        type: Sequelize.STRING(100),
        allowNull: false,
      },
      date: { type: Sequelize.DATEONLY },
      customer_name: {
        type: Sequelize.STRING(200),
        allowNull: false,
      },
      part_number_name: { type: Sequelize.STRING(200) },
      revision: { type: Sequelize.STRING(50) },
      quantity: { type: Sequelize.INTEGER },
      price: { type: Sequelize.DECIMAL(15, 2) },
      lead_time: { type: Sequelize.STRING(100) },
      order_received: {
        type: Sequelize.BOOLEAN,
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

    await queryInterface.addIndex('quotations', ["quotation_reference"], { name: "quotations_quotation_reference", unique: true });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.dropTable('quotations');
  },
};
