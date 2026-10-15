'use strict'

// GENERATED FROM MODELS — apps/sales-service/migrations/sale_invoices
// Source of truth: the model (see script header). Do not edit by hand.
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // Pre-existing database (adopted): table already there → record and stop
    const rows = await queryInterface.sequelize.query(
      "SELECT to_regclass('public.sale_invoices') AS t",
      { type: 'SELECT' }
    );
    if (rows[0].t) return;

    await queryInterface.createTable('sale_invoices', {
      id: {
        type: Sequelize.UUID,
        allowNull: false,
        primaryKey: true,
        defaultValue: Sequelize.UUIDV4,
      },
      invoice_number: {
        type: Sequelize.STRING(100),
        allowNull: false,
      },
      date: { type: Sequelize.DATEONLY },
      po_reference: { type: Sequelize.STRING(100) },
      customer_name: {
        type: Sequelize.STRING(200),
        allowNull: false,
      },
      work_order_batch_number: { type: Sequelize.STRING(100) },
      part_number_name: { type: Sequelize.STRING(200) },
      quantity: { type: Sequelize.INTEGER },
      amount: { type: Sequelize.DECIMAL(15, 4) },
      billing_name: { type: Sequelize.STRING(200) },
      billing_line1: { type: Sequelize.STRING(500) },
      billing_line2: { type: Sequelize.STRING(500) },
      billing_city: { type: Sequelize.STRING(200) },
      billing_state: { type: Sequelize.STRING(100) },
      billing_state_code: { type: Sequelize.STRING(10) },
      billing_pincode: { type: Sequelize.STRING(20) },
      billing_gstin: { type: Sequelize.STRING(30) },
      shipping_name: { type: Sequelize.STRING(200) },
      shipping_line1: { type: Sequelize.STRING(500) },
      shipping_line2: { type: Sequelize.STRING(500) },
      shipping_city: { type: Sequelize.STRING(200) },
      shipping_state: { type: Sequelize.STRING(100) },
      shipping_state_code: { type: Sequelize.STRING(10) },
      shipping_pincode: { type: Sequelize.STRING(20) },
      shipping_gstin: { type: Sequelize.STRING(30) },
      tax_mode: { type: Sequelize.STRING(10) },
      total_taxable: {
        type: Sequelize.DECIMAL(15, 2),
        allowNull: false,
        defaultValue: 0,
      },
      total_discount: {
        type: Sequelize.DECIMAL(15, 2),
        allowNull: false,
        defaultValue: 0,
      },
      cgst: {
        type: Sequelize.DECIMAL(15, 2),
        allowNull: false,
        defaultValue: 0,
      },
      sgst: {
        type: Sequelize.DECIMAL(15, 2),
        allowNull: false,
        defaultValue: 0,
      },
      igst: {
        type: Sequelize.DECIMAL(15, 2),
        allowNull: false,
        defaultValue: 0,
      },
      cess: {
        type: Sequelize.DECIMAL(15, 2),
        allowNull: false,
        defaultValue: 0,
      },
      other_charges: {
        type: Sequelize.DECIMAL(15, 2),
        allowNull: false,
        defaultValue: 0,
      },
      total_amount: {
        type: Sequelize.DECIMAL(15, 2),
        allowNull: false,
        defaultValue: 0,
      },
      notes: { type: Sequelize.TEXT },
      status: {
        type: Sequelize.STRING(30),
        allowNull: false,
        defaultValue: "draft",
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
    await queryInterface.dropTable('sale_invoices');
  },
};
