'use strict'

// GENERATED FROM MODELS — apps/settings-service/migrations/skill_matrix_fields
// Source of truth: the model (see script header). Do not edit by hand.
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // Pre-existing database (adopted): table already there → record and stop
    const rows = await queryInterface.sequelize.query(
      "SELECT to_regclass('public.skill_matrix_fields') AS t",
      { type: 'SELECT' }
    );
    if (rows[0].t) return;

    await queryInterface.createTable('skill_matrix_fields', {
      id: {
        type: Sequelize.UUID,
        allowNull: false,
        primaryKey: true,
        defaultValue: Sequelize.UUIDV4,
      },
      name: {
        type: Sequelize.STRING(200),
        allowNull: false,
      },
      field_type: {
        type: Sequelize.STRING(20),
        allowNull: false,
        defaultValue: "text",
      },
      sort_order: {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 0,
      },
      is_active: {
        type: Sequelize.BOOLEAN,
        allowNull: false,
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

    await queryInterface.addIndex('skill_matrix_fields', ["name"], { name: "skill_matrix_fields_name", unique: true });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.dropTable('skill_matrix_fields');
  },
};
