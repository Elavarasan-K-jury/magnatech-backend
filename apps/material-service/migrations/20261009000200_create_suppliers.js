'use strict'

// GENERATED FROM MODELS — apps/material-service/migrations/suppliers
// Source of truth: the model (see script header). Do not edit by hand.
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // Pre-existing database (adopted): table already there → record and stop
    const rows = await queryInterface.sequelize.query(
      "SELECT to_regclass('public.suppliers') AS t",
      { type: 'SELECT' }
    );
    if (rows[0].t) return;

    await queryInterface.createTable('suppliers', {
      id: {
        type: Sequelize.UUID,
        allowNull: false,
        primaryKey: true,
        defaultValue: Sequelize.UUIDV4,
      },
      name: {
        type: Sequelize.STRING(500),
        allowNull: false,
      },
      code: {
        type: Sequelize.STRING(50),
        allowNull: false,
      },
      contact_person: { type: Sequelize.STRING(500) },
      email: { type: Sequelize.STRING(500) },
      phone: { type: Sequelize.STRING(500) },
      address: { type: Sequelize.TEXT },
      address_line_1: { type: Sequelize.TEXT },
      address_line_2: { type: Sequelize.TEXT },
      address_line_3: { type: Sequelize.TEXT },
      address_line_4: { type: Sequelize.TEXT },
      tax_id: { type: Sequelize.STRING(500) },
      gst_doc_url: { type: Sequelize.STRING(500) },
      pan_doc_url: { type: Sequelize.STRING(500) },
      registration_form_url: { type: Sequelize.STRING(500) },
      is_active: {
        type: Sequelize.BOOLEAN,
        defaultValue: true,
      },
      supplier_scope: { type: Sequelize.STRING(100) },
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

    await queryInterface.addIndex('suppliers', ["code"], { name: "suppliers_code", unique: true });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.dropTable('suppliers');
  },
};
