'use strict'

// GENERATED FROM MODELS — apps/maintenance-service/migrations/spares_management
// Source of truth: the model (see script header). Do not edit by hand.
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // Pre-existing database (adopted): table already there → record and stop
    const rows = await queryInterface.sequelize.query(
      "SELECT to_regclass('public.spares_management') AS t",
      { type: 'SELECT' }
    );
    if (rows[0].t) return;

    await queryInterface.createTable('spares_management', {
      id: {
        type: Sequelize.UUID,
        allowNull: false,
        primaryKey: true,
        defaultValue: Sequelize.UUIDV4,
      },
      spare_part_id: {
        type: Sequelize.STRING,
        allowNull: false,
      },
      spare_part_name: {
        type: Sequelize.STRING,
        allowNull: false,
      },
      linked_machine_id: { type: Sequelize.STRING },
      linked_machine_name: { type: Sequelize.STRING },
      quantity_in_stock: { type: Sequelize.DECIMAL },
      unit: {
        type: Sequelize.STRING,
        allowNull: false,
      },
      reorder_level: { type: Sequelize.INTEGER },
      supplier_name: { type: Sequelize.STRING(500) },
      last_purchase_date: { type: Sequelize.DATEONLY },
      storage_location: { type: Sequelize.STRING(500) },
      remarks: { type: Sequelize.STRING(500) },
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
    await queryInterface.dropTable('spares_management');
  },
};
