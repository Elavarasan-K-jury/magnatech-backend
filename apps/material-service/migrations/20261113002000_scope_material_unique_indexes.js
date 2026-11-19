'use strict'

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface) {
    await queryInterface.sequelize.query('DROP INDEX IF EXISTS "customers_code"')
    await queryInterface.sequelize.query('DROP INDEX IF EXISTS "suppliers_code"')
    await queryInterface.sequelize.query('DROP INDEX IF EXISTS "uq_mr_component"')
    await queryInterface.sequelize.query('CREATE UNIQUE INDEX IF NOT EXISTS "customers_plant_code" ON "customers" ("plant_id", "code")')
    await queryInterface.sequelize.query('CREATE UNIQUE INDEX IF NOT EXISTS "suppliers_plant_code" ON "suppliers" ("plant_id", "code")')
    await queryInterface.sequelize.query('CREATE UNIQUE INDEX IF NOT EXISTS "uq_mr_component" ON "material_requirements" ("plant_id", "mr_number", "component_part_no") WHERE "mr_number" IS NOT NULL')
  },

  async down(queryInterface) {
    await queryInterface.sequelize.query('DROP INDEX IF EXISTS "customers_plant_code"')
    await queryInterface.sequelize.query('DROP INDEX IF EXISTS "suppliers_plant_code"')
    await queryInterface.sequelize.query('DROP INDEX IF EXISTS "uq_mr_component"')
    await queryInterface.sequelize.query('CREATE UNIQUE INDEX IF NOT EXISTS "customers_code" ON "customers" ("code")')
    await queryInterface.sequelize.query('CREATE UNIQUE INDEX IF NOT EXISTS "suppliers_code" ON "suppliers" ("code")')
    await queryInterface.sequelize.query('CREATE UNIQUE INDEX IF NOT EXISTS "uq_mr_component" ON "material_requirements" ("mr_number", "component_part_no") WHERE "mr_number" IS NOT NULL')
  },
}
