'use strict'

// GENERATED FROM MODELS — apps/material-service/migrations/material_requirements
// Source of truth: the model (see script header). Do not edit by hand.
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // Pre-existing database (adopted): table already there → record and stop
    const rows = await queryInterface.sequelize.query(
      "SELECT to_regclass('public.material_requirements') AS t",
      { type: 'SELECT' }
    );
    if (rows[0].t) return;

    await queryInterface.createTable('material_requirements', {
      id: {
        type: Sequelize.UUID,
        allowNull: false,
        primaryKey: true,
        defaultValue: Sequelize.UUIDV4,
      },
      mr_number: { type: Sequelize.STRING(100) },
      work_order_id: { type: Sequelize.UUID },
      work_order_batch_number: { type: Sequelize.STRING(100) },
      batch_number: { type: Sequelize.STRING(100) },
      work_order_date: { type: Sequelize.DATEONLY },
      product_part_no: { type: Sequelize.STRING(100) },
      product_part_name: { type: Sequelize.STRING(200) },
      component_part_no: {
        type: Sequelize.STRING(100),
        allowNull: false,
      },
      component_part_name: { type: Sequelize.STRING(200) },
      unit: { type: Sequelize.STRING(50) },
      quantity_required: {
        type: Sequelize.DECIMAL(15, 4),
        allowNull: false,
      },
      quantity_total: {
        type: Sequelize.DECIMAL(15, 4),
        allowNull: false,
      },
      issued_quantity: {
        type: Sequelize.DECIMAL(15, 4),
        allowNull: false,
        defaultValue: 0,
      },
      status: {
        type: Sequelize.STRING(20),
        allowNull: false,
        defaultValue: "Open",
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
    await queryInterface.dropTable('material_requirements');
  },
};
