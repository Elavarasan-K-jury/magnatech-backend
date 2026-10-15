'use strict'

// GENERATED FROM MODELS — apps/production-service/migrations/fixture_details
// Source of truth: the model (see script header). Do not edit by hand.
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // Pre-existing database (adopted): table already there → record and stop
    const rows = await queryInterface.sequelize.query(
      "SELECT to_regclass('public.fixture_details') AS t",
      { type: 'SELECT' }
    );
    if (rows[0].t) return;

    await queryInterface.createTable('fixture_details', {
      id: {
        type: Sequelize.UUID,
        allowNull: false,
        primaryKey: true,
        defaultValue: Sequelize.UUIDV4,
      },
      fixture_id: {
        type: Sequelize.STRING(100),
        allowNull: false,
      },
      fixture_name: {
        type: Sequelize.STRING(200),
        allowNull: false,
      },
      linked_part_number: { type: Sequelize.STRING(200) },
      linked_machine: { type: Sequelize.STRING(200) },
      condition: {
        type: Sequelize.STRING(100),
        defaultValue: "Good",
      },
      location: { type: Sequelize.STRING(255) },
      last_maintenance_date: { type: Sequelize.DATEONLY },
      remarks: { type: Sequelize.TEXT },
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
    await queryInterface.dropTable('fixture_details');
  },
};
