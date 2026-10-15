'use strict'

// One-time capture of performance indexes that exist on the production DB
// but are not declared in any model (kept in migrations so fresh installs
// get the same query plans). All statements are IF NOT EXISTS → safe everywhere.
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.sequelize.query(
      "CREATE INDEX IF NOT EXISTS idx_sales_customers_active ON public.sales_customers USING btree (is_customer_active)"
    );
    await queryInterface.sequelize.query(
      "CREATE INDEX IF NOT EXISTS idx_sales_customers_email ON public.sales_customers USING btree (email_1)"
    );
    await queryInterface.sequelize.query(
      "CREATE INDEX IF NOT EXISTS idx_sales_customers_name ON public.sales_customers USING btree (customer_name)"
    );
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.sequelize.query("DROP INDEX IF EXISTS idx_sales_customers_active");
    await queryInterface.sequelize.query("DROP INDEX IF EXISTS idx_sales_customers_email");
    await queryInterface.sequelize.query("DROP INDEX IF EXISTS idx_sales_customers_name");
  },
};
