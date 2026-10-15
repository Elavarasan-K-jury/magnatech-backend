'use strict'

// GENERATED FROM MODELS — apps/quality-service/migrations/inspection_readings
// Source of truth: the model (see script header). Do not edit by hand.
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // Pre-existing database (adopted): table already there → record and stop
    const rows = await queryInterface.sequelize.query(
      "SELECT to_regclass('public.inspection_readings') AS t",
      { type: 'SELECT' }
    );
    if (rows[0].t) return;

    await queryInterface.createTable('inspection_readings', {
      id: {
        type: Sequelize.UUID,
        allowNull: false,
        primaryKey: true,
        defaultValue: Sequelize.UUIDV4,
      },
      inspection_no: {
        type: Sequelize.STRING,
        allowNull: false,
      },
      inspection_type: {
        type: Sequelize.STRING,
        allowNull: false,
      },
      quality_plan_id: {
        type: Sequelize.UUID,
        allowNull: false,
      },
      quality_plan_line_id: {
        type: Sequelize.UUID,
        allowNull: false,
      },
      serial_number: {
        type: Sequelize.STRING,
        allowNull: false,
      },
      actual_value: {
        type: Sequelize.STRING,
        allowNull: false,
      },
      remarks: { type: Sequelize.TEXT },
      result: {
        type: Sequelize.STRING,
        allowNull: false,
      },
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
    await queryInterface.dropTable('inspection_readings');
  },
};
