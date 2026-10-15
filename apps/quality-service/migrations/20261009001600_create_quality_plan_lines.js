'use strict'

// GENERATED FROM MODELS — apps/quality-service/migrations/quality_plan_lines
// Source of truth: the model (see script header). Do not edit by hand.
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // Pre-existing database (adopted): table already there → record and stop
    const rows = await queryInterface.sequelize.query(
      "SELECT to_regclass('public.quality_plan_lines') AS t",
      { type: 'SELECT' }
    );
    if (rows[0].t) return;

    await queryInterface.createTable('quality_plan_lines', {
      id: {
        type: Sequelize.UUID,
        allowNull: false,
        primaryKey: true,
        defaultValue: Sequelize.UUIDV4,
      },
      quality_plan_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: "quality_plans", key: "id" },
        onDelete: "CASCADE",
        onUpdate: "CASCADE",
      },
      balloon_no: { type: Sequelize.STRING(50) },
      zone: { type: Sequelize.STRING(50) },
      dimn_desc: { type: Sequelize.TEXT },
      characteristic: {
        type: Sequelize.STRING(200),
        allowNull: false,
      },
      basic_dimn: { type: Sequelize.STRING(50) },
      unit: { type: Sequelize.STRING(50) },
      tol_lower: { type: Sequelize.STRING(50) },
      tol_upper: { type: Sequelize.STRING(50) },
      instrument_required: { type: Sequelize.STRING(200) },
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
    await queryInterface.dropTable('quality_plan_lines');
  },
};
