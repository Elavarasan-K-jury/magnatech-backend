'use strict'

// GENERATED FROM MODELS — apps/sales-service/migrations/sales_customers
// Source of truth: the model (see script header). Do not edit by hand.
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // Pre-existing database (adopted): table already there → record and stop
    const rows = await queryInterface.sequelize.query(
      "SELECT to_regclass('public.sales_customers') AS t",
      { type: 'SELECT' }
    );
    if (rows[0].t) return;

    await queryInterface.createTable('sales_customers', {
      id: {
        type: Sequelize.UUID,
        allowNull: false,
        primaryKey: true,
        defaultValue: Sequelize.UUIDV4,
      },
      customer_name: {
        type: Sequelize.STRING(500),
        allowNull: false,
      },
      customer_id: {
        type: Sequelize.STRING(100),
        allowNull: false,
      },
      contact_person_1: {
        type: Sequelize.STRING(500),
        allowNull: false,
      },
      contact_person_2: { type: Sequelize.STRING(500) },
      phone_1: {
        type: Sequelize.STRING(500),
        allowNull: false,
      },
      phone_2: { type: Sequelize.STRING(500) },
      email_1: { type: Sequelize.STRING(500) },
      email_2: { type: Sequelize.STRING(500) },
      address_line_1: { type: Sequelize.STRING(500) },
      address_line_2: { type: Sequelize.STRING(500) },
      address_line_3: { type: Sequelize.STRING(500) },
      address_line_4: { type: Sequelize.STRING(500) },
      country: { type: Sequelize.STRING(500) },
      pincode: { type: Sequelize.STRING(500) },
      state: { type: Sequelize.STRING(500) },
      same_billing_shipping: {
        type: Sequelize.BOOLEAN,
        defaultValue: true,
      },
      shipping_address_line_1: { type: Sequelize.STRING(500) },
      shipping_address_line_2: { type: Sequelize.STRING(500) },
      shipping_address_line_3: { type: Sequelize.STRING(500) },
      shipping_address_line_4: { type: Sequelize.STRING(500) },
      shipping_country: { type: Sequelize.STRING(500) },
      shipping_pincode: { type: Sequelize.STRING(500) },
      shipping_state: { type: Sequelize.STRING(500) },
      shipping_gstin_no: { type: Sequelize.STRING(500) },
      gstin_no: { type: Sequelize.STRING(500) },
      pan_no: { type: Sequelize.STRING(500) },
      is_customer_active: {
        type: Sequelize.BOOLEAN,
        defaultValue: true,
      },
      customer_segment: {
        type: Sequelize.STRING(100),
        allowNull: false,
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

    await queryInterface.addIndex('sales_customers', ["customer_id"], { name: "sales_customers_customer_id", unique: true });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.dropTable('sales_customers');
  },
};
