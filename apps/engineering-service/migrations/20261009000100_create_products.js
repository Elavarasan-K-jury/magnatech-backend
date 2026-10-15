'use strict'

// GENERATED FROM MODELS — apps/engineering-service/migrations/products
// Source of truth: the model (see script header). Do not edit by hand.
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // Pre-existing database (adopted): table already there → record and stop
    const rows = await queryInterface.sequelize.query(
      "SELECT to_regclass('public.products') AS t",
      { type: 'SELECT' }
    );
    if (rows[0].t) return;

    await queryInterface.createTable('products', {
      id: {
        type: Sequelize.UUID,
        allowNull: false,
        primaryKey: true,
        defaultValue: Sequelize.UUIDV4,
      },
      product_no: {
        type: Sequelize.STRING(100),
        allowNull: false,
      },
      name: {
        type: Sequelize.STRING(200),
        allowNull: false,
      },
      revision: { type: Sequelize.STRING(50) },
      drawing_no: { type: Sequelize.STRING(100) },
      drawing_revision: { type: Sequelize.STRING(50) },
      process_sheet: { type: Sequelize.STRING(200) },
      process_sheet_revision: { type: Sequelize.STRING(50) },
      drawing_file_url: { type: Sequelize.STRING(500) },
      drawing_file_name: { type: Sequelize.STRING(200) },
      process_sheet_file_url: { type: Sequelize.STRING(500) },
      process_sheet_file_name: { type: Sequelize.STRING(200) },
      approval_status: {
        type: Sequelize.STRING(20),
        allowNull: false,
        defaultValue: "Pending",
      },
      status: {
        type: Sequelize.STRING(20),
        allowNull: false,
        defaultValue: "Active",
      },
      source_order_number: { type: Sequelize.STRING(100) },
      source_customer: { type: Sequelize.STRING(200) },
      rm_weight: { type: Sequelize.DECIMAL(10, 3) },
      finished_goods_weight: { type: Sequelize.DECIMAL(10, 3) },
      scrap_weight: { type: Sequelize.DECIMAL(10, 3) },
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
    await queryInterface.dropTable('products');
  },
};
