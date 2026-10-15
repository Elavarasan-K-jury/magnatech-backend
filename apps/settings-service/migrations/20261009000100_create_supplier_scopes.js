'use strict'

// GENERATED FROM MODELS — apps/settings-service/migrations/supplier_scopes
// Source of truth: the model (see script header). Do not edit by hand.
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // Pre-existing database (adopted): table already there → record and stop
    const rows = await queryInterface.sequelize.query(
      "SELECT to_regclass('public.supplier_scopes') AS t",
      { type: 'SELECT' }
    );
    if (rows[0].t) return;

    await queryInterface.createTable('supplier_scopes', {
      id: {
        type: Sequelize.UUID,
        allowNull: false,
        primaryKey: true,
        defaultValue: Sequelize.UUIDV4,
      },
      name: {
        type: Sequelize.STRING(100),
        allowNull: false,
      },
      description: { type: Sequelize.STRING(500) },
      is_active: {
        type: Sequelize.BOOLEAN,
        defaultValue: true,
      },
      is_locked: {
        type: Sequelize.BOOLEAN,
        defaultValue: false,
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

    await queryInterface.addIndex('supplier_scopes', ["name"], { name: "supplier_scopes_name", unique: true });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.dropTable('supplier_scopes');
  },
};
