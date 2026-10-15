'use strict'

// One-time capture of performance indexes that exist on the production DB
// but are not declared in any model (kept in migrations so fresh installs
// get the same query plans). All statements are IF NOT EXISTS → safe everywhere.
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.sequelize.query(
      "CREATE INDEX IF NOT EXISTS idx_le_date ON public.log_entries USING btree (date)"
    );
    await queryInterface.sequelize.query(
      "CREATE INDEX IF NOT EXISTS idx_le_rc ON public.log_entries USING btree (route_card_no)"
    );
    await queryInterface.sequelize.query(
      "CREATE INDEX IF NOT EXISTS idx_ms_date ON public.machine_schedules USING btree (scheduled_date)"
    );
    await queryInterface.sequelize.query(
      "CREATE INDEX IF NOT EXISTS idx_ms_machine ON public.machine_schedules USING btree (machine_name)"
    );
    await queryInterface.sequelize.query(
      "CREATE INDEX IF NOT EXISTS idx_ms_status ON public.machine_schedules USING btree (status)"
    );
    await queryInterface.sequelize.query(
      "CREATE INDEX IF NOT EXISTS idx_rc_status ON public.route_cards USING btree (status)"
    );
    await queryInterface.sequelize.query(
      "CREATE INDEX IF NOT EXISTS idx_rc_wo ON public.route_cards USING btree (work_order_id)"
    );
    await queryInterface.sequelize.query(
      "CREATE INDEX IF NOT EXISTS idx_rcl_rc ON public.route_card_lines USING btree (route_card_id)"
    );
    await queryInterface.sequelize.query(
      "CREATE INDEX IF NOT EXISTS idx_rcl_status ON public.route_card_lines USING btree (status)"
    );
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.sequelize.query("DROP INDEX IF EXISTS idx_le_date");
    await queryInterface.sequelize.query("DROP INDEX IF EXISTS idx_le_rc");
    await queryInterface.sequelize.query("DROP INDEX IF EXISTS idx_ms_date");
    await queryInterface.sequelize.query("DROP INDEX IF EXISTS idx_ms_machine");
    await queryInterface.sequelize.query("DROP INDEX IF EXISTS idx_ms_status");
    await queryInterface.sequelize.query("DROP INDEX IF EXISTS idx_rc_status");
    await queryInterface.sequelize.query("DROP INDEX IF EXISTS idx_rc_wo");
    await queryInterface.sequelize.query("DROP INDEX IF EXISTS idx_rcl_rc");
    await queryInterface.sequelize.query("DROP INDEX IF EXISTS idx_rcl_status");
  },
};
