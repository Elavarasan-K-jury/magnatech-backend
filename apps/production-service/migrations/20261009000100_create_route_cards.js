'use strict'

// GENERATED FROM MODELS — apps/production-service/migrations/route_cards
// Source of truth: the model (see script header). Do not edit by hand.
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // Pre-existing database (adopted): table already there → record and stop
    const rows = await queryInterface.sequelize.query(
      "SELECT to_regclass('public.route_cards') AS t",
      { type: 'SELECT' }
    );
    if (rows[0].t) return;

    await queryInterface.createTable('route_cards', {
      id: {
        type: Sequelize.UUID,
        allowNull: false,
        primaryKey: true,
        defaultValue: Sequelize.UUIDV4,
      },
      route_card_no: {
        type: Sequelize.STRING(100),
        allowNull: false,
      },
      work_order_id: {
        type: Sequelize.STRING(100),
        allowNull: false,
      },
      batch_id: { type: Sequelize.UUID },
      product_id: { type: Sequelize.STRING(100) },
      work_order_batch_number: { type: Sequelize.STRING(100) },
      part_number_name: { type: Sequelize.STRING(200) },
      revision: { type: Sequelize.STRING(50) },
      date_created: { type: Sequelize.DATEONLY },
      total_operations: {
        type: Sequelize.INTEGER,
        defaultValue: 0,
      },
      status: {
        type: Sequelize.STRING(50),
        defaultValue: "Pending",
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
    await queryInterface.dropTable('route_cards');
  },
};
