'use strict'

// GENERATED FROM MODELS — apps/maintenance-service/migrations/maintenance_details
// Source of truth: the model (see script header). Do not edit by hand.
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // Pre-existing database (adopted): table already there → record and stop
    const rows = await queryInterface.sequelize.query(
      "SELECT to_regclass('public.maintenance_details') AS t",
      { type: 'SELECT' }
    );
    if (rows[0].t) return;

    await queryInterface.createTable('maintenance_details', {
      id: {
        type: Sequelize.UUID,
        allowNull: false,
        primaryKey: true,
        defaultValue: Sequelize.UUIDV4,
      },
      maintenance_no: {
        type: Sequelize.STRING,
        allowNull: false,
      },
      date: { type: Sequelize.DATEONLY },
      machine_id: {
        type: Sequelize.STRING,
        allowNull: false,
      },
      machine_name: {
        type: Sequelize.STRING,
        allowNull: false,
      },
      related_pm_id: { type: Sequelize.STRING },
      planned_maintenance_id: { type: Sequelize.UUID },
      maintenance_type: {
        type: Sequelize.STRING,
        allowNull: false,
      },
      checklist: { type: Sequelize.JSON },
      completed_at: { type: Sequelize.DATE },
      problem_description: {
        type: Sequelize.STRING(500),
        allowNull: false,
      },
      action_taken: { type: Sequelize.STRING(500) },
      spares_used: { type: Sequelize.STRING(500) },
      downtime_start: { type: Sequelize.DATE },
      downtime_end: { type: Sequelize.DATE },
      downtime_duration: { type: Sequelize.STRING },
      technician_name: {
        type: Sequelize.STRING(500),
        allowNull: false,
      },
      status: {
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
    await queryInterface.dropTable('maintenance_details');
  },
};
