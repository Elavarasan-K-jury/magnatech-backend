'use strict'

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface) {
    await queryInterface.sequelize.query(
      "ALTER TABLE fai_lines ALTER COLUMN char_no TYPE varchar(100) USING char_no::varchar"
    );
  },
  async down(queryInterface) {
    await queryInterface.sequelize.query(
      "ALTER TABLE fai_lines ALTER COLUMN char_no TYPE integer USING nullif(char_no, '')::integer"
    );
  },
};
