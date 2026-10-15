'use strict'

// One-time capture of performance indexes that exist on the production DB
// but are not declared in any model (kept in migrations so fresh installs
// get the same query plans). All statements are IF NOT EXISTS → safe everywhere.
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.sequelize.query(
      "CREATE INDEX IF NOT EXISTS idx_calibration_history_instrument ON public.calibration_history USING btree (instrument_id)"
    );
    await queryInterface.sequelize.query(
      "CREATE INDEX IF NOT EXISTS idx_calibration_plan_instrument ON public.calibration_plans USING btree (instrument_id)"
    );
    await queryInterface.sequelize.query(
      "CREATE INDEX IF NOT EXISTS idx_calibration_plan_status ON public.calibration_plans USING btree (status)"
    );
    await queryInterface.sequelize.query(
      "CREATE INDEX IF NOT EXISTS idx_capa_ncr ON public.capa_records USING btree (ncr_id)"
    );
    await queryInterface.sequelize.query(
      "CREATE INDEX IF NOT EXISTS idx_capa_status ON public.capa_records USING btree (status)"
    );
    await queryInterface.sequelize.query(
      "CREATE INDEX IF NOT EXISTS idx_complaint_customer ON public.customer_complaints USING btree (customer_id)"
    );
    await queryInterface.sequelize.query(
      "CREATE INDEX IF NOT EXISTS idx_complaint_number ON public.customer_complaints USING btree (complaint_number)"
    );
    await queryInterface.sequelize.query(
      "CREATE INDEX IF NOT EXISTS idx_complaint_status ON public.customer_complaints USING btree (status)"
    );
    await queryInterface.sequelize.query(
      "CREATE INDEX IF NOT EXISTS idx_eight_d_corrective_actions_report_id ON public.eight_d_corrective_actions USING btree (report_id)"
    );
    await queryInterface.sequelize.query(
      "CREATE INDEX IF NOT EXISTS idx_eight_d_ica_actions_report_id ON public.eight_d_ica_actions USING btree (report_id)"
    );
    await queryInterface.sequelize.query(
      "CREATE INDEX IF NOT EXISTS idx_eight_d_reports_created_at ON public.eight_d_reports USING btree (created_at DESC)"
    );
    await queryInterface.sequelize.query(
      "CREATE INDEX IF NOT EXISTS idx_eight_d_reports_status ON public.eight_d_reports USING btree (status)"
    );
    await queryInterface.sequelize.query(
      "CREATE INDEX IF NOT EXISTS idx_eight_d_similar_processes_report_id ON public.eight_d_similar_processes USING btree (report_id)"
    );
    await queryInterface.sequelize.query(
      "CREATE INDEX IF NOT EXISTS idx_eight_d_team_members_report_id ON public.eight_d_team_members USING btree (report_id)"
    );
    await queryInterface.sequelize.query(
      "CREATE INDEX IF NOT EXISTS idx_eight_d_why_rows_report_id ON public.eight_d_why_rows USING btree (report_id)"
    );
    await queryInterface.sequelize.query(
      "CREATE INDEX IF NOT EXISTS idx_fai_index_parts_report_id ON public.fai_index_parts USING btree (fai_report_id)"
    );
    await queryInterface.sequelize.query(
      "CREATE INDEX IF NOT EXISTS idx_fai_lines_report_id ON public.fai_lines USING btree (fai_report_id)"
    );
    await queryInterface.sequelize.query(
      "CREATE INDEX IF NOT EXISTS idx_fai_material_processes_report_id ON public.fai_material_processes USING btree (fai_report_id)"
    );
    await queryInterface.sequelize.query(
      "CREATE INDEX IF NOT EXISTS idx_fai_reports_created_at ON public.fai_reports USING btree (created_at DESC)"
    );
    await queryInterface.sequelize.query(
      "CREATE INDEX IF NOT EXISTS idx_fai_reports_status ON public.fai_reports USING btree (status)"
    );
    await queryInterface.sequelize.query(
      "CREATE INDEX IF NOT EXISTS idx_ncr_number ON public.non_conformance_reports USING btree (nc_number)"
    );
    await queryInterface.sequelize.query(
      "CREATE INDEX IF NOT EXISTS idx_ncr_part ON public.non_conformance_reports USING btree (part_number)"
    );
    await queryInterface.sequelize.query(
      "CREATE INDEX IF NOT EXISTS idx_ncr_severity ON public.non_conformance_reports USING btree (severity)"
    );
    await queryInterface.sequelize.query(
      "CREATE INDEX IF NOT EXISTS idx_ncr_source ON public.non_conformance_reports USING btree (source)"
    );
    await queryInterface.sequelize.query(
      "CREATE INDEX IF NOT EXISTS idx_ncr_status ON public.non_conformance_reports USING btree (status)"
    );
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.sequelize.query("DROP INDEX IF EXISTS idx_calibration_history_instrument");
    await queryInterface.sequelize.query("DROP INDEX IF EXISTS idx_calibration_plan_instrument");
    await queryInterface.sequelize.query("DROP INDEX IF EXISTS idx_calibration_plan_status");
    await queryInterface.sequelize.query("DROP INDEX IF EXISTS idx_capa_ncr");
    await queryInterface.sequelize.query("DROP INDEX IF EXISTS idx_capa_status");
    await queryInterface.sequelize.query("DROP INDEX IF EXISTS idx_complaint_customer");
    await queryInterface.sequelize.query("DROP INDEX IF EXISTS idx_complaint_number");
    await queryInterface.sequelize.query("DROP INDEX IF EXISTS idx_complaint_status");
    await queryInterface.sequelize.query("DROP INDEX IF EXISTS idx_eight_d_corrective_actions_report_id");
    await queryInterface.sequelize.query("DROP INDEX IF EXISTS idx_eight_d_ica_actions_report_id");
    await queryInterface.sequelize.query("DROP INDEX IF EXISTS idx_eight_d_reports_created_at");
    await queryInterface.sequelize.query("DROP INDEX IF EXISTS idx_eight_d_reports_status");
    await queryInterface.sequelize.query("DROP INDEX IF EXISTS idx_eight_d_similar_processes_report_id");
    await queryInterface.sequelize.query("DROP INDEX IF EXISTS idx_eight_d_team_members_report_id");
    await queryInterface.sequelize.query("DROP INDEX IF EXISTS idx_eight_d_why_rows_report_id");
    await queryInterface.sequelize.query("DROP INDEX IF EXISTS idx_fai_index_parts_report_id");
    await queryInterface.sequelize.query("DROP INDEX IF EXISTS idx_fai_lines_report_id");
    await queryInterface.sequelize.query("DROP INDEX IF EXISTS idx_fai_material_processes_report_id");
    await queryInterface.sequelize.query("DROP INDEX IF EXISTS idx_fai_reports_created_at");
    await queryInterface.sequelize.query("DROP INDEX IF EXISTS idx_fai_reports_status");
    await queryInterface.sequelize.query("DROP INDEX IF EXISTS idx_ncr_number");
    await queryInterface.sequelize.query("DROP INDEX IF EXISTS idx_ncr_part");
    await queryInterface.sequelize.query("DROP INDEX IF EXISTS idx_ncr_severity");
    await queryInterface.sequelize.query("DROP INDEX IF EXISTS idx_ncr_source");
    await queryInterface.sequelize.query("DROP INDEX IF EXISTS idx_ncr_status");
  },
};
