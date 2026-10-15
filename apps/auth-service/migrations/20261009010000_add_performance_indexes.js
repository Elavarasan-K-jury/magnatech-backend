'use strict'

// One-time capture of performance indexes that exist on the production DB
// but are not declared in any model (kept in migrations so fresh installs
// get the same query plans). All statements are IF NOT EXISTS → safe everywhere.
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.sequelize.query(
      "CREATE INDEX IF NOT EXISTS idx_login_logs_created ON public.login_logs USING btree (created_at)"
    );
    await queryInterface.sequelize.query(
      "CREATE INDEX IF NOT EXISTS idx_login_logs_email ON public.login_logs USING btree (email)"
    );
    await queryInterface.sequelize.query(
      "CREATE INDEX IF NOT EXISTS idx_users_active ON public.users USING btree (is_active)"
    );
    await queryInterface.sequelize.query(
      "CREATE INDEX IF NOT EXISTS idx_users_department ON public.users USING btree (department_id)"
    );
    await queryInterface.sequelize.query(
      "CREATE INDEX IF NOT EXISTS idx_users_email ON public.users USING btree (email)"
    );
    await queryInterface.sequelize.query(
      "CREATE INDEX IF NOT EXISTS idx_users_employee_code ON public.users USING btree (employee_code)"
    );
    await queryInterface.sequelize.query(
      "CREATE INDEX IF NOT EXISTS idx_users_role ON public.users USING btree (role_id)"
    );
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.sequelize.query("DROP INDEX IF EXISTS idx_login_logs_created");
    await queryInterface.sequelize.query("DROP INDEX IF EXISTS idx_login_logs_email");
    await queryInterface.sequelize.query("DROP INDEX IF EXISTS idx_users_active");
    await queryInterface.sequelize.query("DROP INDEX IF EXISTS idx_users_department");
    await queryInterface.sequelize.query("DROP INDEX IF EXISTS idx_users_email");
    await queryInterface.sequelize.query("DROP INDEX IF EXISTS idx_users_employee_code");
    await queryInterface.sequelize.query("DROP INDEX IF EXISTS idx_users_role");
  },
};
