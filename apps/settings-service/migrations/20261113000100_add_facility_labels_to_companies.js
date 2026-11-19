'use strict'

module.exports = {
  async up(queryInterface) {
    await queryInterface.sequelize.query(
      'ALTER TABLE companies ADD COLUMN IF NOT EXISTS facility_label_singular VARCHAR(50) NOT NULL DEFAULT \'Plant\''
    )
    await queryInterface.sequelize.query(
      'ALTER TABLE companies ADD COLUMN IF NOT EXISTS facility_label_plural VARCHAR(50) NOT NULL DEFAULT \'Plants\''
    )
  },

  async down(queryInterface) {
    await queryInterface.sequelize.query(
      'ALTER TABLE companies DROP COLUMN IF EXISTS facility_label_plural'
    )
    await queryInterface.sequelize.query(
      'ALTER TABLE companies DROP COLUMN IF EXISTS facility_label_singular'
    )
  },
}
