'use strict'

// GENERATED FROM MODELS — apps/material-service/migrations/material_inwards
// Source of truth: the model (see script header). Do not edit by hand.
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // Pre-existing database (adopted): table already there → record and stop
    const rows = await queryInterface.sequelize.query(
      "SELECT to_regclass('public.material_inwards') AS t",
      { type: 'SELECT' }
    );
    if (rows[0].t) return;

    await queryInterface.createTable('material_inwards', {
      id: {
        type: Sequelize.UUID,
        allowNull: false,
        primaryKey: true,
        defaultValue: Sequelize.UUIDV4,
      },
      challan_no: {
        type: Sequelize.STRING(100),
        allowNull: false,
      },
      challan_date: { type: Sequelize.DATEONLY },
      customer_id: {
        type: Sequelize.UUID,
        references: { model: "customers", key: "id" },
        onDelete: "SET NULL",
        onUpdate: "CASCADE",
      },
      material_type: { type: Sequelize.STRING(100) },
      excise_challan_no: { type: Sequelize.STRING(100) },
      excise_challan_date: { type: Sequelize.DATEONLY },
      status: {
        type: Sequelize.STRING(20),
        defaultValue: "open",
      },
      notes: { type: Sequelize.TEXT },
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
    await queryInterface.dropTable('material_inwards');
  },
};
