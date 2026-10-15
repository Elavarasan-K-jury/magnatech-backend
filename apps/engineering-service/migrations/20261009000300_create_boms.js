'use strict'

// GENERATED FROM MODELS — apps/engineering-service/migrations/boms
// Source of truth: the model (see script header). Do not edit by hand.
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // Pre-existing database (adopted): table already there → record and stop
    const rows = await queryInterface.sequelize.query(
      "SELECT to_regclass('public.boms') AS t",
      { type: 'SELECT' }
    );
    if (rows[0].t) return;

    await queryInterface.createTable('boms', {
      id: {
        type: Sequelize.UUID,
        allowNull: false,
        primaryKey: true,
        defaultValue: Sequelize.UUIDV4,
      },
      product_part_id: {
        type: Sequelize.STRING(100),
        allowNull: false,
      },
      product_part_no: { type: Sequelize.STRING(100) },
      product_part_type: { type: Sequelize.STRING(50) },
      component_part_id: {
        type: Sequelize.STRING(100),
        allowNull: false,
      },
      component_part_no: { type: Sequelize.STRING(100) },
      component_part_name: { type: Sequelize.STRING(200) },
      quantity_required: {
        type: Sequelize.DECIMAL(15, 4),
        allowNull: false,
      },
      unit: { type: Sequelize.STRING(50) },
      revision: { type: Sequelize.STRING(50) },
      component_revision: { type: Sequelize.STRING(50) },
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
    await queryInterface.dropTable('boms');
  },
};
