'use strict'

// GENERATED FROM MODELS — apps/sales-service/migrations/customer_order_lines
// Source of truth: the model (see script header). Do not edit by hand.
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // Pre-existing database (adopted): table already there → record and stop
    const rows = await queryInterface.sequelize.query(
      "SELECT to_regclass('public.customer_order_lines') AS t",
      { type: 'SELECT' }
    );
    if (rows[0].t) return;

    await queryInterface.createTable('customer_order_lines', {
      id: {
        type: Sequelize.UUID,
        allowNull: false,
        primaryKey: true,
        defaultValue: Sequelize.UUIDV4,
      },
      customer_order_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: "customer_orders", key: "id" },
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
      order_quantity: { type: Sequelize.INTEGER },
      agreed_quantity: { type: Sequelize.INTEGER },
      agreed_date: { type: Sequelize.DATEONLY },
      delivery_date: { type: Sequelize.DATEONLY },
      required_date: { type: Sequelize.DATEONLY },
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
    await queryInterface.dropTable('customer_order_lines');
  },
};
