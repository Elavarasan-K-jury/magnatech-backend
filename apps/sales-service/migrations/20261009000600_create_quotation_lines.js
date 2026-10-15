'use strict'

// GENERATED FROM MODELS — apps/sales-service/migrations/quotation_lines
// Source of truth: the model (see script header). Do not edit by hand.
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // Pre-existing database (adopted): table already there → record and stop
    const rows = await queryInterface.sequelize.query(
      "SELECT to_regclass('public.quotation_lines') AS t",
      { type: 'SELECT' }
    );
    if (rows[0].t) return;

    await queryInterface.createTable('quotation_lines', {
      id: {
        type: Sequelize.UUID,
        allowNull: false,
        primaryKey: true,
        defaultValue: Sequelize.UUIDV4,
      },
      quotation_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: "quotations", key: "id" },
        onDelete: "CASCADE",
        onUpdate: "CASCADE",
      },
      product_id: { type: Sequelize.STRING(100) },
      product_no_name: {
        type: Sequelize.STRING(200),
        allowNull: false,
      },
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
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.dropTable('quotation_lines');
  },
};
