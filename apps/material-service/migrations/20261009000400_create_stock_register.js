'use strict'

// GENERATED FROM MODELS — apps/material-service/migrations/stock_register
// Source of truth: the model (see script header). Do not edit by hand.
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // Pre-existing database (adopted): table already there → record and stop
    const rows = await queryInterface.sequelize.query(
      "SELECT to_regclass('public.stock_register') AS t",
      { type: 'SELECT' }
    );
    if (rows[0].t) return;

    await queryInterface.createTable('stock_register', {
      id: {
        type: Sequelize.UUID,
        allowNull: false,
        primaryKey: true,
        defaultValue: Sequelize.UUIDV4,
      },
      part_number: {
        type: Sequelize.STRING(200),
        allowNull: false,
      },
      description: { type: Sequelize.STRING(500) },
      unit: { type: Sequelize.STRING(50) },
      location_bin: { type: Sequelize.STRING(100) },
      current_stock: {
        type: Sequelize.DECIMAL(15, 4),
        defaultValue: 0,
      },
      reorder_level: { type: Sequelize.DECIMAL(15, 4) },
      last_updated: { type: Sequelize.DATE },
      make: { type: Sequelize.STRING(200) },
      manufacturer: { type: Sequelize.STRING(200) },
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
    await queryInterface.dropTable('stock_register');
  },
};
