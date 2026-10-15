'use strict'

// GENERATED FROM MODELS — apps/material-service/migrations/material_returned_notes
// Source of truth: the model (see script header). Do not edit by hand.
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // Pre-existing database (adopted): table already there → record and stop
    const rows = await queryInterface.sequelize.query(
      "SELECT to_regclass('public.material_returned_notes') AS t",
      { type: 'SELECT' }
    );
    if (rows[0].t) return;

    await queryInterface.createTable('material_returned_notes', {
      id: {
        type: Sequelize.UUID,
        allowNull: false,
        primaryKey: true,
        defaultValue: Sequelize.UUIDV4,
      },
      return_note_no: {
        type: Sequelize.STRING(100),
        allowNull: false,
      },
      date: { type: Sequelize.DATEONLY },
      mr_number: { type: Sequelize.STRING(100) },
      mr_requirement_id: { type: Sequelize.UUID },
      work_order_batch_number: { type: Sequelize.STRING(100) },
      product_part_no: { type: Sequelize.STRING(200) },
      component_part_no: {
        type: Sequelize.STRING(200),
        allowNull: false,
      },
      component_part_name: { type: Sequelize.STRING(500) },
      unit: { type: Sequelize.STRING(50) },
      quantity_required: { type: Sequelize.DECIMAL(15, 4) },
      quantity_issued: { type: Sequelize.DECIMAL(15, 4) },
      quantity_returned: {
        type: Sequelize.DECIMAL(15, 4),
        allowNull: false,
      },
      reason: { type: Sequelize.STRING(500) },
      remarks: { type: Sequelize.STRING(500) },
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
    await queryInterface.dropTable('material_returned_notes');
  },
};
