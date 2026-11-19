'use strict'

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface) {
    await queryInterface.sequelize.query('DROP INDEX IF EXISTS "quotations_quotation_reference"')
    await queryInterface.sequelize.query('DROP INDEX IF EXISTS "sales_customers_customer_id"')
    await queryInterface.sequelize.query('CREATE UNIQUE INDEX IF NOT EXISTS "quotations_plant_reference" ON "quotations" ("plant_id", "quotation_reference")')
    await queryInterface.sequelize.query('CREATE UNIQUE INDEX IF NOT EXISTS "sales_customers_plant_customer" ON "sales_customers" ("plant_id", "customer_id")')
  },

  async down(queryInterface) {
    await queryInterface.sequelize.query('DROP INDEX IF EXISTS "quotations_plant_reference"')
    await queryInterface.sequelize.query('DROP INDEX IF EXISTS "sales_customers_plant_customer"')
    await queryInterface.sequelize.query('CREATE UNIQUE INDEX IF NOT EXISTS "quotations_quotation_reference" ON "quotations" ("quotation_reference")')
    await queryInterface.sequelize.query('CREATE UNIQUE INDEX IF NOT EXISTS "sales_customers_customer_id" ON "sales_customers" ("customer_id")')
  },
}
