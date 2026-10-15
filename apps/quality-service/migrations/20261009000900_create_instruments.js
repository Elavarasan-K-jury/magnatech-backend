'use strict'

// GENERATED FROM MODELS — apps/quality-service/migrations/instruments
// Source of truth: the model (see script header). Do not edit by hand.
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // Pre-existing database (adopted): table already there → record and stop
    const rows = await queryInterface.sequelize.query(
      "SELECT to_regclass('public.instruments') AS t",
      { type: 'SELECT' }
    );
    if (rows[0].t) return;

    await queryInterface.createTable('instruments', {
      id: {
        type: Sequelize.UUID,
        allowNull: false,
        primaryKey: true,
        defaultValue: Sequelize.UUIDV4,
      },
      instrument_id: {
        type: Sequelize.STRING,
        allowNull: false,
      },
      instrument_name: {
        type: Sequelize.STRING,
        allowNull: false,
      },
      make_model: { type: Sequelize.STRING },
      range: { type: Sequelize.STRING },
      least_count: { type: Sequelize.STRING },
      calibration_frequency: { type: Sequelize.STRING },
      acceptable_error: { type: Sequelize.STRING },
      date_of_purchase: { type: Sequelize.DATEONLY },
      location: { type: Sequelize.STRING },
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
    await queryInterface.dropTable('instruments');
  },
};
