'use strict'

const { ensureMainPlant } = require('../../../scripts/migrations/addPlantScope')

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface) {
    const plantId = await ensureMainPlant(queryInterface)

    await queryInterface.sequelize.query(
      `INSERT INTO user_plant_assignments
         (id, user_id, plant_id, is_primary, status, valid_from, reason, created_at, updated_at)
       SELECT gen_random_uuid(), u.id, :plantId, true, 'active', NOW(), 'Legacy backfill', NOW(), NOW()
       FROM users u
       LEFT JOIN roles r ON r.id = u.role_id
       WHERE u.deleted_at IS NULL
         AND (r.slug IS NULL OR r.slug <> 'system-admin')
         AND NOT EXISTS (
           SELECT 1 FROM user_plant_assignments a
           WHERE a.user_id = u.id AND a.deleted_at IS NULL AND a.valid_to IS NULL
         )`,
      { replacements: { plantId } },
    )
  },

  async down(queryInterface) {
    await queryInterface.sequelize.query(
      `DELETE FROM user_plant_assignments
       WHERE reason = 'Legacy backfill'
         AND plant_id = (SELECT id FROM plants WHERE code = 'MAIN')`,
    )
  },
}
