'use strict'

// GENERATED FROM MODELS — apps/settings-service/migrations/companies
// Source of truth: the model (see script header). Do not edit by hand.
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // Pre-existing database (adopted): table already there → record and stop
    const rows = await queryInterface.sequelize.query(
      "SELECT to_regclass('public.companies') AS t",
      { type: 'SELECT' }
    );
    if (rows[0].t) return;

    await queryInterface.createTable('companies', {
      id: {
        type: Sequelize.UUID,
        allowNull: false,
        primaryKey: true,
        defaultValue: Sequelize.UUIDV4,
      },
      name: { type: Sequelize.STRING(200) },
      address: { type: Sequelize.TEXT },
      pincode: { type: Sequelize.STRING(20) },
      state: { type: Sequelize.STRING(100) },
      country: { type: Sequelize.STRING(100) },
      logo_url: { type: Sequelize.STRING(500) },
      logo_url_dark: { type: Sequelize.STRING(500) },
      gst_number: { type: Sequelize.STRING(50) },
      email: { type: Sequelize.STRING(200) },
      phone: { type: Sequelize.STRING(30) },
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
    await queryInterface.dropTable('companies');
  },
};
