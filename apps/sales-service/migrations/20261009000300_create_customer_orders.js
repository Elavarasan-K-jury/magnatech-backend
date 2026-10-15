'use strict'

// GENERATED FROM MODELS — apps/sales-service/migrations/customer_orders
// Source of truth: the model (see script header). Do not edit by hand.
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // Pre-existing database (adopted): table already there → record and stop
    const rows = await queryInterface.sequelize.query(
      "SELECT to_regclass('public.customer_orders') AS t",
      { type: 'SELECT' }
    );
    if (rows[0].t) return;

    await queryInterface.createTable('customer_orders', {
      id: {
        type: Sequelize.UUID,
        allowNull: false,
        primaryKey: true,
        defaultValue: Sequelize.UUIDV4,
      },
      order_number: {
        type: Sequelize.STRING(100),
        allowNull: false,
      },
      date: { type: Sequelize.DATEONLY },
      customer_name: {
        type: Sequelize.STRING(200),
        allowNull: false,
      },
      quotation_reference: { type: Sequelize.STRING(100) },
      product_id: { type: Sequelize.STRING(100) },
      part_number_name: { type: Sequelize.STRING(200) },
      revision: { type: Sequelize.STRING(50) },
      quantity: { type: Sequelize.INTEGER },
      price: { type: Sequelize.DECIMAL(15, 4) },
      order_quantity: { type: Sequelize.DECIMAL(15, 4) },
      agreed_quantity: { type: Sequelize.DECIMAL(15, 4) },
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
    await queryInterface.dropTable('customer_orders');
  },
};
