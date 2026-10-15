'use strict'

// GENERATED FROM MODELS — apps/settings-service/migrations/backups
// Source of truth: the model (see script header). Do not edit by hand.
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // Pre-existing database (adopted): table already there → record and stop
    const rows = await queryInterface.sequelize.query(
      "SELECT to_regclass('public.backups') AS t",
      { type: 'SELECT' }
    );
    if (rows[0].t) return;

    await queryInterface.createTable('backups', {
      id: {
        type: Sequelize.UUID,
        allowNull: false,
        primaryKey: true,
        defaultValue: Sequelize.UUIDV4,
      },
      type: {
        type: Sequelize.STRING(20),
        allowNull: false,
        defaultValue: "manual",
      },
      status: {
        type: Sequelize.STRING(20),
        allowNull: false,
        defaultValue: "running",
      },
      file_path: {
        type: Sequelize.STRING(500),
        allowNull: false,
      },
      size_bytes: {
        type: Sequelize.BIGINT,
        allowNull: false,
        defaultValue: 0,
      },
      emailed: {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: false,
      },
      email_error: { type: Sequelize.TEXT },
      error: { type: Sequelize.TEXT },
      created_by: { type: Sequelize.UUID },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
      },
      updated_at: {
        type: Sequelize.DATE,
        allowNull: false,
      }
    });

    await queryInterface.addIndex('backups', ["status"], { name: "backups_status" });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.dropTable('backups');
  },
};
