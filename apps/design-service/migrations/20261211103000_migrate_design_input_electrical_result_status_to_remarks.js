'use strict'

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface) {
    const [{ t: rowTable }] = await queryInterface.sequelize.query(
      "SELECT to_regclass('public.design_input_report_rows') AS t",
      { type: 'SELECT' }
    )

    if (!rowTable) return

    await queryInterface.sequelize.query(`
      UPDATE design_input_report_rows
      SET data = (data - 'resultStatus')
        || jsonb_build_object('remarks', COALESCE(NULLIF(data->>'remarks', ''), data->>'resultStatus'))
      WHERE section = 'electrical'
        AND data ? 'resultStatus'
    `)
  },

  async down() {
    // No-op: reverting would overwrite newer remarks with the legacy resultStatus key.
  },
}
