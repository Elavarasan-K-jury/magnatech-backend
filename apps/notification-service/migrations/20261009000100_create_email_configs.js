'use strict'

// GENERATED FROM MODELS — apps/notification-service/migrations/email_configs
// Source of truth: the model (see script header). Do not edit by hand.
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // Pre-existing database (adopted): table already there → record and stop
    const rows = await queryInterface.sequelize.query(
      "SELECT to_regclass('public.email_configs') AS t",
      { type: 'SELECT' }
    );
    if (rows[0].t) return;

    await queryInterface.createTable('email_configs', {
      id: {
        type: Sequelize.UUID,
        allowNull: false,
        primaryKey: true,
        defaultValue: Sequelize.UUIDV4,
      },
      smtp_host: {
        type: Sequelize.STRING(200),
        allowNull: false,
      },
      smtp_port: {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 587,
      },
      smtp_user: {
        type: Sequelize.STRING(200),
        allowNull: false,
      },
      smtp_pass: {
        type: Sequelize.STRING(500),
        allowNull: false,
      },
      from_name: {
        type: Sequelize.STRING(200),
        allowNull: false,
        defaultValue: "Aerospace ERP",
      },
      from_email: {
        type: Sequelize.STRING(200),
        allowNull: false,
      },
      use_tls: {
        type: Sequelize.BOOLEAN,
        defaultValue: true,
      },
      is_active: {
        type: Sequelize.BOOLEAN,
        defaultValue: true,
      },
      createdAt: {
        type: Sequelize.DATE,
        allowNull: false,
      },
      updatedAt: {
        type: Sequelize.DATE,
        allowNull: false,
      },
      deletedAt: { type: Sequelize.DATE }
    });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.dropTable('email_configs');
  },
};
