'use strict'

// GENERATED FROM MODELS — apps/material-service/migrations/material_returns
// Source of truth: the model (see script header). Do not edit by hand.
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // Pre-existing database (adopted): table already there → record and stop
    const rows = await queryInterface.sequelize.query(
      "SELECT to_regclass('public.material_returns') AS t",
      { type: 'SELECT' }
    );
    if (rows[0].t) return;

    await queryInterface.createTable('material_returns', {
      id: {
        type: Sequelize.UUID,
        allowNull: false,
        primaryKey: true,
        defaultValue: Sequelize.UUIDV4,
      },
      return_no: {
        type: Sequelize.STRING(100),
        allowNull: false,
      },
      return_note_no: { type: Sequelize.STRING(100) },
      returned_note_id: { type: Sequelize.UUID },
      verified_at: { type: Sequelize.DATE },
      date: { type: Sequelize.DATEONLY },
      issue_no: { type: Sequelize.STRING(100) },
      ms_issue_id: { type: Sequelize.UUID },
      mr_number: { type: Sequelize.STRING(100) },
      part_number: {
        type: Sequelize.STRING(200),
        allowNull: false,
      },
      description: { type: Sequelize.STRING(500) },
      quantity_issued: { type: Sequelize.DECIMAL(15, 4) },
      quantity_returned: {
        type: Sequelize.DECIMAL(15, 4),
        allowNull: false,
      },
      reason: { type: Sequelize.STRING(500) },
      remarks: { type: Sequelize.STRING(500) },
      make: { type: Sequelize.STRING(200) },
      manufacturer: { type: Sequelize.STRING(200) },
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
    await queryInterface.dropTable('material_returns');
  },
};
