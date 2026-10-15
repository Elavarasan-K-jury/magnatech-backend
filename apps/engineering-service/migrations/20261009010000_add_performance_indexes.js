'use strict'

// One-time capture of performance indexes that exist on the production DB
// but are not declared in any model (kept in migrations so fresh installs
// get the same query plans). All statements are IF NOT EXISTS → safe everywhere.
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.sequelize.query(
      "CREATE INDEX IF NOT EXISTS idx_eca_ecn ON public.engineering_change_actions USING btree (ecn_id)"
    );
    await queryInterface.sequelize.query(
      "CREATE INDEX IF NOT EXISTS idx_ecn_number ON public.engineering_change_notes USING btree (ecn_no)"
    );
    await queryInterface.sequelize.query(
      "CREATE INDEX IF NOT EXISTS idx_ecn_product ON public.engineering_change_notes USING btree (product_id)"
    );
    await queryInterface.sequelize.query(
      "CREATE INDEX IF NOT EXISTS idx_ecn_status ON public.engineering_change_notes USING btree (approval_status)"
    );
    await queryInterface.sequelize.query(
      "CREATE INDEX IF NOT EXISTS idx_parts_number ON public.parts USING btree (part_no)"
    );
    await queryInterface.sequelize.query(
      "CREATE INDEX IF NOT EXISTS idx_process_product ON public.process_details USING btree (product_id)"
    );
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.sequelize.query("DROP INDEX IF EXISTS idx_eca_ecn");
    await queryInterface.sequelize.query("DROP INDEX IF EXISTS idx_ecn_number");
    await queryInterface.sequelize.query("DROP INDEX IF EXISTS idx_ecn_product");
    await queryInterface.sequelize.query("DROP INDEX IF EXISTS idx_ecn_status");
    await queryInterface.sequelize.query("DROP INDEX IF EXISTS idx_parts_number");
    await queryInterface.sequelize.query("DROP INDEX IF EXISTS idx_process_product");
  },
};
