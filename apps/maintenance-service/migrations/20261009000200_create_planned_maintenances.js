'use strict'

// GENERATED FROM MODELS — apps/maintenance-service/migrations/planned_maintenances
// Source of truth: the model (see script header). Do not edit by hand.
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // Pre-existing database (adopted): table already there → record and stop
    const rows = await queryInterface.sequelize.query(
      "SELECT to_regclass('public.planned_maintenances') AS t",
      { type: 'SELECT' }
    );
    if (rows[0].t) return;

    await queryInterface.createTable('planned_maintenances', {
      id: {
        type: Sequelize.UUID,
        allowNull: false,
        primaryKey: true,
        defaultValue: Sequelize.UUIDV4,
      },
      pm_id: {
        type: Sequelize.STRING,
        allowNull: false,
      },
      machine_id: {
        type: Sequelize.STRING,
        allowNull: false,
      },
      machine_name: {
        type: Sequelize.STRING,
        allowNull: false,
      },
      maintenance_type: { type: Sequelize.STRING },
      frequency: {
        type: Sequelize.STRING,
        allowNull: false,
      },
      frequency_value: { type: Sequelize.INTEGER },
      checkpoints: { type: Sequelize.JSON },
      last_done_date: { type: Sequelize.DATEONLY },
      next_due_date: { type: Sequelize.DATEONLY },
      responsible_person: { type: Sequelize.STRING(500) },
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
    await queryInterface.dropTable('planned_maintenances');
  },
};
