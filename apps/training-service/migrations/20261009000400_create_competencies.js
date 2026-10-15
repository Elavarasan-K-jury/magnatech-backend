'use strict'

// GENERATED FROM MODELS — apps/training-service/migrations/competencies
// Source of truth: the model (see script header). Do not edit by hand.
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // Pre-existing database (adopted): table already there → record and stop
    const rows = await queryInterface.sequelize.query(
      "SELECT to_regclass('public.competencies') AS t",
      { type: 'SELECT' }
    );
    if (rows[0].t) return;

    await queryInterface.createTable('competencies', {
      id: {
        type: Sequelize.UUID,
        allowNull: false,
        primaryKey: true,
        defaultValue: Sequelize.UUIDV4,
      },
      name: { type: Sequelize.STRING(200) },
      description: { type: Sequelize.TEXT },
      category: { type: Sequelize.STRING(100) },
      role_id: { type: Sequelize.UUID },
      eligibility: { type: Sequelize.TEXT },
      basic_skill: { type: Sequelize.TEXT },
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

    await queryInterface.addIndex('competencies', ["name"], { name: "competencies_name", unique: true });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.dropTable('competencies');
  },
};
