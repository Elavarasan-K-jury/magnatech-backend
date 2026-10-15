'use strict'

// GENERATED FROM MODELS — apps/material-service/migrations/purchase_orders
// Source of truth: the model (see script header). Do not edit by hand.
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // Pre-existing database (adopted): table already there → record and stop
    const rows = await queryInterface.sequelize.query(
      "SELECT to_regclass('public.purchase_orders') AS t",
      { type: 'SELECT' }
    );
    if (rows[0].t) return;

    await queryInterface.createTable('purchase_orders', {
      id: {
        type: Sequelize.UUID,
        allowNull: false,
        primaryKey: true,
        defaultValue: Sequelize.UUIDV4,
      },
      po_number: {
        type: Sequelize.STRING(100),
        allowNull: false,
      },
      supplier_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: "suppliers", key: "id" },
        onDelete: "CASCADE",
        onUpdate: "CASCADE",
      },
      po_date: { type: Sequelize.DATEONLY },
      supplier_reference: { type: Sequelize.STRING(500) },
      supplier_reference_date: { type: Sequelize.DATEONLY },
      currency: {
        type: Sequelize.STRING(10),
        defaultValue: "Rs",
      },
      notes: { type: Sequelize.TEXT },
      required_date: { type: Sequelize.DATEONLY },
      not_later_date: { type: Sequelize.DATEONLY },
      status: {
        type: Sequelize.STRING(20),
        defaultValue: "draft",
      },
      revision: {
        type: Sequelize.INTEGER,
        defaultValue: 1,
      },
      cgst: {
        type: Sequelize.DECIMAL(5, 2),
        defaultValue: 0,
      },
      sgst: {
        type: Sequelize.DECIMAL(5, 2),
        defaultValue: 0,
      },
      igst: {
        type: Sequelize.DECIMAL(5, 2),
        defaultValue: 0,
      },
      total_payable_amount: {
        type: Sequelize.DECIMAL(15, 2),
        defaultValue: 0,
      },
      same_billing_shipping: {
        type: Sequelize.BOOLEAN,
        defaultValue: true,
      },
      shipping_address_line1: { type: Sequelize.TEXT },
      shipping_address_line2: { type: Sequelize.TEXT },
      shipping_address_line3: { type: Sequelize.TEXT },
      shipping_address_line4: { type: Sequelize.TEXT },
      shipping_state: { type: Sequelize.STRING(100) },
      shipping_state_code: { type: Sequelize.STRING(10) },
      shipping_gstin: { type: Sequelize.STRING(20) },
      delivery_note: { type: Sequelize.TEXT },
      transport_mode: { type: Sequelize.STRING(100) },
      payment_terms: { type: Sequelize.STRING(200) },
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
    await queryInterface.dropTable('purchase_orders');
  },
};
