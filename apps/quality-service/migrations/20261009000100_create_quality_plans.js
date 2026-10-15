'use strict'

// GENERATED FROM MODELS — apps/quality-service/migrations/quality_plans
// Source of truth: the model (see script header). Do not edit by hand.
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // Pre-existing database (adopted): table already there → record and stop
    const rows = await queryInterface.sequelize.query(
      "SELECT to_regclass('public.quality_plans') AS t",
      { type: 'SELECT' }
    );
    if (rows[0].t) return;

    await queryInterface.createTable('quality_plans', {
      id: {
        type: Sequelize.UUID,
        allowNull: false,
        primaryKey: true,
        defaultValue: Sequelize.UUIDV4,
      },
      plan_id: {
        type: Sequelize.STRING,
        allowNull: false,
      },
      product_part_no: {
        type: Sequelize.STRING,
        allowNull: false,
      },
      product_name: { type: Sequelize.STRING(200) },
      revision: { type: Sequelize.STRING(50) },
      process_id: { type: Sequelize.STRING(100) },
      process_name: { type: Sequelize.STRING(200) },
      samples_required: {
        type: Sequelize.INTEGER,
        defaultValue: null,
      },
      final_inspection: {
        type: Sequelize.BOOLEAN,
        allowNull: false,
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
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.dropTable('quality_plans');
  },
};
