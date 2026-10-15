'use strict'

// GENERATED FROM MODELS — apps/settings-service/migrations/data_wipes
// Source of truth: the model (see script header). Do not edit by hand.
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // Pre-existing database (adopted): table already there → record and stop
    const rows = await queryInterface.sequelize.query(
      "SELECT to_regclass('public.data_wipes') AS t",
      { type: 'SELECT' }
    );
    if (rows[0].t) return;

    await queryInterface.createTable('data_wipes', {
      id: {
        type: Sequelize.UUID,
        allowNull: false,
        primaryKey: true,
        defaultValue: Sequelize.UUIDV4,
      },
      status: {
        type: Sequelize.STRING(20),
        allowNull: false,
        defaultValue: "active",
      },
      wiped_at: {
        type: Sequelize.DATE,
        allowNull: false,
      },
      purge_at: {
        type: Sequelize.DATE,
        allowNull: false,
      },
      table_count: {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 0,
      },
      dump_path: {
        type: Sequelize.STRING(500),
        allowNull: false,
      },
      files_stashed: {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: false,
      },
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

    await queryInterface.addIndex('data_wipes', ["status"], { name: "data_wipes_status" });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.dropTable('data_wipes');
  },
};
