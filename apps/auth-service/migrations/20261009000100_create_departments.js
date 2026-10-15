'use strict'

// GENERATED FROM MODELS — apps/auth-service/migrations/departments
// Source of truth: the model (see script header). Do not edit by hand.
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // Pre-existing database (adopted): table already there → record and stop
    const rows = await queryInterface.sequelize.query(
      "SELECT to_regclass('public.departments') AS t",
      { type: 'SELECT' }
    );
    if (rows[0].t) return;

    await queryInterface.createTable('departments', {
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
      slug: {
        type: Sequelize.STRING(100),
        allowNull: false,
      },
      description: { type: Sequelize.TEXT },
      is_active: {
        type: Sequelize.BOOLEAN,
        defaultValue: true,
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

    await queryInterface.addIndex('departments', ["name"], { name: "departments_name", unique: true });
    await queryInterface.addIndex('departments', ["slug"], { name: "departments_slug", unique: true });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.dropTable('departments');
  },
};
