'use strict'

// GENERATED FROM MODELS — apps/material-service/migrations/material_inward_lines
// Source of truth: the model (see script header). Do not edit by hand.
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // Pre-existing database (adopted): table already there → record and stop
    const rows = await queryInterface.sequelize.query(
      "SELECT to_regclass('public.material_inward_lines') AS t",
      { type: 'SELECT' }
    );
    if (rows[0].t) return;

    await queryInterface.createTable('material_inward_lines', {
      id: {
        type: Sequelize.UUID,
        allowNull: false,
        primaryKey: true,
        defaultValue: Sequelize.UUIDV4,
      },
      material_inward_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: "material_inwards", key: "id" },
        onDelete: "CASCADE",
        onUpdate: "CASCADE",
      },
      part_id: { type: Sequelize.UUID },
      material_code: { type: Sequelize.STRING(100) },
      quantity: {
        type: Sequelize.DECIMAL(15, 4),
        allowNull: false,
      },
      storage_rack_no: { type: Sequelize.STRING(50) },
      rm_price_per_piece: { type: Sequelize.DECIMAL(15, 4) },
      heat_code: { type: Sequelize.STRING(100) },
      qty_already_dispatched: {
        type: Sequelize.DECIMAL(15, 4),
        defaultValue: 0,
      },
      is_challan_billable: {
        type: Sequelize.BOOLEAN,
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
    await queryInterface.dropTable('material_inward_lines');
  },
};
