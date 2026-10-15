'use strict'

// GENERATED FROM MODELS — apps/production-service/migrations/production_batches
// Source of truth: the model (see script header). Do not edit by hand.
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // Pre-existing database (adopted): table already there → record and stop
    const rows = await queryInterface.sequelize.query(
      "SELECT to_regclass('public.production_batches') AS t",
      { type: 'SELECT' }
    );
    if (rows[0].t) return;

    await queryInterface.createTable('production_batches', {
      id: {
        type: Sequelize.UUID,
        allowNull: false,
        primaryKey: true,
        defaultValue: Sequelize.UUIDV4,
      },
      work_order_id: { type: Sequelize.STRING(100) },
      product_id: {
        type: Sequelize.STRING(100),
        allowNull: false,
      },
      product_no: { type: Sequelize.STRING(100) },
      product_name: { type: Sequelize.STRING(200) },
      batch_number: {
        type: Sequelize.STRING(100),
        allowNull: false,
      },
      series_prefix: { type: Sequelize.STRING(100) },
      series_start: { type: Sequelize.STRING(50) },
      series_end: { type: Sequelize.STRING(50) },
      challan_number: { type: Sequelize.STRING(100) },
      challan_quantity: { type: Sequelize.STRING(50) },
      batch_quantity: { type: Sequelize.STRING(50) },
      heat_code: { type: Sequelize.STRING(100) },
      committed_date: { type: Sequelize.DATEONLY },
      process_id: { type: Sequelize.STRING(100) },
      process_name: { type: Sequelize.STRING(200) },
      revision: { type: Sequelize.STRING(50) },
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
    await queryInterface.dropTable('production_batches');
  },
};
