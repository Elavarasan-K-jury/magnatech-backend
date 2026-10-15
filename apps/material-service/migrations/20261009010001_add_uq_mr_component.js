'use strict'

// Partial unique index also created by server.js bootstrap (belt-and-braces).
// Kept in migrations so the schema is fully described by migration files.
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.sequelize.query(
      `CREATE UNIQUE INDEX IF NOT EXISTS "uq_mr_component" ON public.material_requirements USING btree (mr_number, component_part_no) WHERE (mr_number IS NOT NULL)`
    );
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.sequelize.query(`DROP INDEX IF EXISTS "uq_mr_component"`);
  },
};
