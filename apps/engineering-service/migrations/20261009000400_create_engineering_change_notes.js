'use strict'

// GENERATED FROM MODELS — apps/engineering-service/migrations/engineering_change_notes
// Source of truth: the model (see script header). Do not edit by hand.
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // Pre-existing database (adopted): table already there → record and stop
    const rows = await queryInterface.sequelize.query(
      "SELECT to_regclass('public.engineering_change_notes') AS t",
      { type: 'SELECT' }
    );
    if (rows[0].t) return;

    await queryInterface.createTable('engineering_change_notes', {
      id: {
        type: Sequelize.UUID,
        allowNull: false,
        primaryKey: true,
        defaultValue: Sequelize.UUIDV4,
      },
      ecn_no: {
        type: Sequelize.STRING(100),
        allowNull: false,
      },
      date: { type: Sequelize.DATEONLY },
      product_id: {
        type: Sequelize.STRING(100),
        allowNull: false,
      },
      product_no: { type: Sequelize.STRING(100) },
      name: { type: Sequelize.STRING(500) },
      revision: { type: Sequelize.STRING(50) },
      ecn_details: { type: Sequelize.TEXT },
      part_number: { type: Sequelize.STRING(100) },
      approval_status: {
        type: Sequelize.STRING(50),
        defaultValue: "Pending",
      },
      approved_by: { type: Sequelize.STRING(500) },
      approved_at: { type: Sequelize.DATE },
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
    await queryInterface.dropTable('engineering_change_notes');
  },
};
