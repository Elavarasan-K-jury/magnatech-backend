'use strict'

// One-time capture of performance indexes that exist on the production DB
// but are not declared in any model (kept in migrations so fresh installs
// get the same query plans). All statements are IF NOT EXISTS → safe everywhere.
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.sequelize.query(
      "CREATE INDEX IF NOT EXISTS idx_batch_status ON public.batches USING btree (status)"
    );
    await queryInterface.sequelize.query(
      "CREATE INDEX IF NOT EXISTS idx_customers_active ON public.customers USING btree (is_active)"
    );
    await queryInterface.sequelize.query(
      "CREATE INDEX IF NOT EXISTS idx_customers_code ON public.customers USING btree (code)"
    );
    await queryInterface.sequelize.query(
      "CREATE INDEX IF NOT EXISTS idx_customers_name ON public.customers USING btree (name)"
    );
    await queryInterface.sequelize.query(
      "CREATE INDEX IF NOT EXISTS idx_dc_customer ON public.delivery_challans USING btree (customer_id)"
    );
    await queryInterface.sequelize.query(
      "CREATE INDEX IF NOT EXISTS idx_dc_number ON public.delivery_challans USING btree (dc_number)"
    );
    await queryInterface.sequelize.query(
      "CREATE INDEX IF NOT EXISTS idx_dc_status ON public.delivery_challans USING btree (status)"
    );
    await queryInterface.sequelize.query(
      "CREATE INDEX IF NOT EXISTS idx_dc_supplier ON public.delivery_challans USING btree (supplier_id)"
    );
    await queryInterface.sequelize.query(
      "CREATE INDEX IF NOT EXISTS idx_mi_date ON public.material_issues USING btree (date)"
    );
    await queryInterface.sequelize.query(
      "CREATE INDEX IF NOT EXISTS idx_mi_number ON public.material_issues USING btree (issue_no)"
    );
    await queryInterface.sequelize.query(
      "CREATE INDEX IF NOT EXISTS idx_mr_number ON public.material_returns USING btree (return_no)"
    );
    await queryInterface.sequelize.query(
      "CREATE INDEX IF NOT EXISTS idx_piw_number ON public.purchase_inwards USING btree (purchase_order_id)"
    );
    await queryInterface.sequelize.query(
      "CREATE INDEX IF NOT EXISTS idx_po_date ON public.purchase_orders USING btree (po_date)"
    );
    await queryInterface.sequelize.query(
      "CREATE INDEX IF NOT EXISTS idx_po_number ON public.purchase_orders USING btree (po_number)"
    );
    await queryInterface.sequelize.query(
      "CREATE INDEX IF NOT EXISTS idx_po_status ON public.purchase_orders USING btree (status)"
    );
    await queryInterface.sequelize.query(
      "CREATE INDEX IF NOT EXISTS idx_po_supplier ON public.purchase_orders USING btree (supplier_id)"
    );
    await queryInterface.sequelize.query(
      "CREATE INDEX IF NOT EXISTS idx_pol_po ON public.purchase_order_lines USING btree (purchase_order_id)"
    );
    await queryInterface.sequelize.query(
      "CREATE INDEX IF NOT EXISTS idx_sr_part ON public.stock_register USING btree (part_number)"
    );
    await queryInterface.sequelize.query(
      "CREATE INDEX IF NOT EXISTS idx_suppliers_active ON public.suppliers USING btree (is_active)"
    );
    await queryInterface.sequelize.query(
      "CREATE INDEX IF NOT EXISTS idx_suppliers_code ON public.suppliers USING btree (code)"
    );
    await queryInterface.sequelize.query(
      "CREATE INDEX IF NOT EXISTS idx_suppliers_name ON public.suppliers USING btree (name)"
    );
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.sequelize.query("DROP INDEX IF EXISTS idx_batch_status");
    await queryInterface.sequelize.query("DROP INDEX IF EXISTS idx_customers_active");
    await queryInterface.sequelize.query("DROP INDEX IF EXISTS idx_customers_code");
    await queryInterface.sequelize.query("DROP INDEX IF EXISTS idx_customers_name");
    await queryInterface.sequelize.query("DROP INDEX IF EXISTS idx_dc_customer");
    await queryInterface.sequelize.query("DROP INDEX IF EXISTS idx_dc_number");
    await queryInterface.sequelize.query("DROP INDEX IF EXISTS idx_dc_status");
    await queryInterface.sequelize.query("DROP INDEX IF EXISTS idx_dc_supplier");
    await queryInterface.sequelize.query("DROP INDEX IF EXISTS idx_mi_date");
    await queryInterface.sequelize.query("DROP INDEX IF EXISTS idx_mi_number");
    await queryInterface.sequelize.query("DROP INDEX IF EXISTS idx_mr_number");
    await queryInterface.sequelize.query("DROP INDEX IF EXISTS idx_piw_number");
    await queryInterface.sequelize.query("DROP INDEX IF EXISTS idx_po_date");
    await queryInterface.sequelize.query("DROP INDEX IF EXISTS idx_po_number");
    await queryInterface.sequelize.query("DROP INDEX IF EXISTS idx_po_status");
    await queryInterface.sequelize.query("DROP INDEX IF EXISTS idx_po_supplier");
    await queryInterface.sequelize.query("DROP INDEX IF EXISTS idx_pol_po");
    await queryInterface.sequelize.query("DROP INDEX IF EXISTS idx_sr_part");
    await queryInterface.sequelize.query("DROP INDEX IF EXISTS idx_suppliers_active");
    await queryInterface.sequelize.query("DROP INDEX IF EXISTS idx_suppliers_code");
    await queryInterface.sequelize.query("DROP INDEX IF EXISTS idx_suppliers_name");
  },
};
