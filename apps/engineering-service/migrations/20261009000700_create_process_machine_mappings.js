'use strict'

// GENERATED FROM MODELS — apps/engineering-service/migrations/process_machine_mappings
// Source of truth: the model (see script header). Do not edit by hand.
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // Pre-existing database (adopted): table already there → record and stop
    const rows = await queryInterface.sequelize.query(
      "SELECT to_regclass('public.process_machine_mappings') AS t",
      { type: 'SELECT' }
    );
    if (rows[0].t) return;

    await queryInterface.createTable('process_machine_mappings', {
      id: {
        type: Sequelize.UUID,
        allowNull: false,
        primaryKey: true,
        defaultValue: Sequelize.UUIDV4,
      },
      product_id: {
        type: Sequelize.STRING(100),
        allowNull: false,
      },
      product_number: { type: Sequelize.STRING(100) },
      operation_detail: {
        type: Sequelize.TEXT,
        allowNull: false,
      },
      process_detail_id: { type: Sequelize.STRING(100) },
      machine_name: {
        type: Sequelize.STRING(200),
        allowNull: false,
      },
      machine_id: { type: Sequelize.STRING(100) },
      alternative_machines: { type: Sequelize.JSON },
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
    await queryInterface.dropTable('process_machine_mappings');
  },
};
