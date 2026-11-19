'use strict'

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface) {
    await queryInterface.sequelize.query('DROP INDEX IF EXISTS "fai_reports_fai_no"')
    await queryInterface.sequelize.query('DROP INDEX IF EXISTS "eight_d_reports_report_no"')
    await queryInterface.sequelize.query('CREATE UNIQUE INDEX IF NOT EXISTS "fai_reports_plant_fai_no" ON "fai_reports" ("plant_id", "fai_no")')
    await queryInterface.sequelize.query('CREATE UNIQUE INDEX IF NOT EXISTS "eight_d_reports_plant_report_no" ON "eight_d_reports" ("plant_id", "report_no")')
  },

  async down(queryInterface) {
    await queryInterface.sequelize.query('DROP INDEX IF EXISTS "fai_reports_plant_fai_no"')
    await queryInterface.sequelize.query('DROP INDEX IF EXISTS "eight_d_reports_plant_report_no"')
    await queryInterface.sequelize.query('CREATE UNIQUE INDEX IF NOT EXISTS "fai_reports_fai_no" ON "fai_reports" ("fai_no")')
    await queryInterface.sequelize.query('CREATE UNIQUE INDEX IF NOT EXISTS "eight_d_reports_report_no" ON "eight_d_reports" ("report_no")')
  },
}
