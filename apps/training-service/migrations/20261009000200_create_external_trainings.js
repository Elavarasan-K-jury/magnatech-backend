'use strict'

// GENERATED FROM MODELS — apps/training-service/migrations/external_trainings
// Source of truth: the model (see script header). Do not edit by hand.
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // Pre-existing database (adopted): table already there → record and stop
    const rows = await queryInterface.sequelize.query(
      "SELECT to_regclass('public.external_trainings') AS t",
      { type: 'SELECT' }
    );
    if (rows[0].t) return;

    await queryInterface.createTable('external_trainings', {
      id: {
        type: Sequelize.UUID,
        allowNull: false,
        primaryKey: true,
        defaultValue: Sequelize.UUIDV4,
      },
      topic: {
        type: Sequelize.STRING(500),
        allowNull: false,
      },
      training_date: {
        type: Sequelize.DATEONLY,
        allowNull: false,
      },
      duration_hours: { type: Sequelize.DECIMAL(6, 2) },
      faculties: { type: Sequelize.JSONB },
      attendees: { type: Sequelize.JSONB },
      evaluation_method: { type: Sequelize.STRING(255) },
      scoring_ethos: { type: Sequelize.TEXT },
      score: { type: Sequelize.DECIMAL(6, 2) },
      passing_score: { type: Sequelize.DECIMAL(6, 2) },
      effectiveness: { type: Sequelize.ENUM("excellent", "good", "average", "poor") },
      evaluated_by: { type: Sequelize.STRING(500) },
      remarks: { type: Sequelize.TEXT },
      certificate_issued_by: { type: Sequelize.STRING(500) },
      certificate_url: { type: Sequelize.STRING(1000) },
      certificate_file_name: { type: Sequelize.STRING(500) },
      status: {
        type: Sequelize.ENUM("scheduled", "completed", "cancelled"),
        allowNull: false,
        defaultValue: "completed",
      },
      created_by: { type: Sequelize.STRING(500) },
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
    await queryInterface.dropTable('external_trainings');
  },
};
