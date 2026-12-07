'use strict'

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface) {
    await queryInterface.sequelize.query('DROP INDEX IF EXISTS "sub_assemblies_plant_code"')
    await queryInterface.sequelize.query('DROP INDEX IF EXISTS "sub_assemblies_product_name"')
    await queryInterface.sequelize.query(
      `CREATE UNIQUE INDEX IF NOT EXISTS "sub_assemblies_plant_code_revision"
       ON "sub_assemblies" ("plant_id", lower("code"), COALESCE(lower("revision"), ''))
       WHERE "deleted_at" IS NULL`
    )
    await queryInterface.sequelize.query(
      `CREATE UNIQUE INDEX IF NOT EXISTS "sub_assemblies_product_name_revision"
       ON "sub_assemblies" ("plant_id", "product_id", lower("name"), COALESCE(lower("revision"), ''))
       WHERE "deleted_at" IS NULL`
    )
  },

  async down(queryInterface) {
    await queryInterface.sequelize.query('DROP INDEX IF EXISTS "sub_assemblies_plant_code_revision"')
    await queryInterface.sequelize.query('DROP INDEX IF EXISTS "sub_assemblies_product_name_revision"')
    await queryInterface.sequelize.query(
      'CREATE UNIQUE INDEX IF NOT EXISTS "sub_assemblies_plant_code" ON "sub_assemblies" ("plant_id", lower("code")) WHERE "deleted_at" IS NULL'
    )
    await queryInterface.sequelize.query(
      'CREATE UNIQUE INDEX IF NOT EXISTS "sub_assemblies_product_name" ON "sub_assemblies" ("plant_id", "product_id", lower("name")) WHERE "deleted_at" IS NULL'
    )
  },
}
