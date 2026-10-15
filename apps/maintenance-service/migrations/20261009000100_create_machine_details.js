'use strict'

// GENERATED FROM MODELS — apps/maintenance-service/migrations/machine_details
// Source of truth: the model (see script header). Do not edit by hand.
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // Pre-existing database (adopted): table already there → record and stop
    const rows = await queryInterface.sequelize.query(
      "SELECT to_regclass('public.machine_details') AS t",
      { type: 'SELECT' }
    );
    if (rows[0].t) return;

    await queryInterface.createTable('machine_details', {
      id: {
        type: Sequelize.UUID,
        allowNull: false,
        primaryKey: true,
        defaultValue: Sequelize.UUIDV4,
      },
      machine_id: {
        type: Sequelize.STRING,
        allowNull: false,
      },
      machine_name: {
        type: Sequelize.STRING,
        allowNull: false,
      },
      machine_type: {
        type: Sequelize.STRING,
        allowNull: false,
      },
      make_model: { type: Sequelize.STRING },
      location: { type: Sequelize.STRING },
      status: {
        type: Sequelize.STRING,
        allowNull: false,
      },
      installation_date: { type: Sequelize.DATEONLY },
      last_maintenance_date: { type: Sequelize.DATEONLY },
      maintenance_types: {
        type: Sequelize.JSON,
        allowNull: false,
        defaultValue: [],
      },
      specification: { type: Sequelize.STRING(500) },
      remarks: { type: Sequelize.STRING },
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
    await queryInterface.dropTable('machine_details');
  },
};
