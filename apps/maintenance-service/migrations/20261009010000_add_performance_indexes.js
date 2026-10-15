'use strict'

// One-time capture of performance indexes that exist on the production DB
// but are not declared in any model (kept in migrations so fresh installs
// get the same query plans). All statements are IF NOT EXISTS → safe everywhere.
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.sequelize.query(
      "CREATE INDEX IF NOT EXISTS idx_md_date ON public.maintenance_details USING btree (date)"
    );
    await queryInterface.sequelize.query(
      "CREATE INDEX IF NOT EXISTS idx_md_machine ON public.maintenance_details USING btree (machine_id)"
    );
    await queryInterface.sequelize.query(
      "CREATE INDEX IF NOT EXISTS idx_md_status ON public.maintenance_details USING btree (status)"
    );
    await queryInterface.sequelize.query(
      "CREATE INDEX IF NOT EXISTS idx_pm_machine ON public.planned_maintenances USING btree (machine_id)"
    );
    await queryInterface.sequelize.query(
      "CREATE INDEX IF NOT EXISTS idx_pm_next_due ON public.planned_maintenances USING btree (next_due_date)"
    );
    await queryInterface.sequelize.query(
      "CREATE INDEX IF NOT EXISTS idx_pm_status ON public.planned_maintenances USING btree (status)"
    );
    await queryInterface.sequelize.query(
      "CREATE INDEX IF NOT EXISTS idx_sm_machine ON public.spares_management USING btree (linked_machine_id)"
    );
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.sequelize.query("DROP INDEX IF EXISTS idx_md_date");
    await queryInterface.sequelize.query("DROP INDEX IF EXISTS idx_md_machine");
    await queryInterface.sequelize.query("DROP INDEX IF EXISTS idx_md_status");
    await queryInterface.sequelize.query("DROP INDEX IF EXISTS idx_pm_machine");
    await queryInterface.sequelize.query("DROP INDEX IF EXISTS idx_pm_next_due");
    await queryInterface.sequelize.query("DROP INDEX IF EXISTS idx_pm_status");
    await queryInterface.sequelize.query("DROP INDEX IF EXISTS idx_sm_machine");
  },
};
