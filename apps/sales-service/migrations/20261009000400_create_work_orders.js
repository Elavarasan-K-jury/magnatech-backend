'use strict'

// GENERATED FROM MODELS — apps/sales-service/migrations/work_orders
// Source of truth: the model (see script header). Do not edit by hand.
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // Pre-existing database (adopted): table already there → record and stop
    const rows = await queryInterface.sequelize.query(
      "SELECT to_regclass('public.work_orders') AS t",
      { type: 'SELECT' }
    );
    if (rows[0].t) return;

    await queryInterface.createTable('work_orders', {
      id: {
        type: Sequelize.UUID,
        allowNull: false,
        primaryKey: true,
        defaultValue: Sequelize.UUIDV4,
      },
      customer_order_id: {
        type: Sequelize.STRING(100),
        allowNull: false,
      },
      customer_order_number: { type: Sequelize.STRING(100) },
      product_id: { type: Sequelize.STRING(100) },
      date: { type: Sequelize.DATEONLY },
      work_order_batch_number: {
        type: Sequelize.STRING(100),
        allowNull: false,
      },
      work_order_date: { type: Sequelize.DATEONLY },
      part_number_name: { type: Sequelize.STRING(200) },
      revision: { type: Sequelize.STRING(50) },
      quantity: { type: Sequelize.INTEGER },
      delivery_date: { type: Sequelize.DATEONLY },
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
    await queryInterface.dropTable('work_orders');
  },
};
