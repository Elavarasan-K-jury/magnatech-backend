'use strict'

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface) {
    await queryInterface.sequelize.query(
      "ALTER TABLE fai_reports ALTER COLUMN status DROP NOT NULL"
    );
  },
  async down(queryInterface) {
    await queryInterface.sequelize.query(
      "UPDATE fai_reports SET status = 'draft' WHERE status IS NULL"
    );
    await queryInterface.sequelize.query(
      "ALTER TABLE fai_reports ALTER COLUMN status SET NOT NULL"
    );
  },
};
