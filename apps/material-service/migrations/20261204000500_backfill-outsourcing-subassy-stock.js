'use strict'

const crypto = require('crypto')

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface) {
    const { sequelize } = queryInterface
    await sequelize.transaction(async (transaction) => {
      const rows = await sequelize.query(
        `SELECT oil.plant_id AS "plantId",
                oil.sub_assembly_code AS "code",
                MAX(oil.sub_assembly_name) AS "name",
                MAX(oil.unit) AS "unit",
                SUM(COALESCE(oil.quantity_accepted, 0)) AS "quantity"
         FROM outsourcing_inward_lines oil
         JOIN outsourcing_inwards oi ON oi.id = oil.outsourcing_inward_id
         WHERE oil.deleted_at IS NULL
           AND oi.deleted_at IS NULL
           AND oil.sub_assembly_code IS NOT NULL
           AND COALESCE(oil.quantity_accepted, 0) > 0
         GROUP BY oil.plant_id, oil.sub_assembly_code`,
        { type: sequelize.QueryTypes.SELECT, transaction }
      )

      for (const row of rows) {
        const quantity = Number(row.quantity) || 0
        if (quantity <= 0) continue
        const description = row.name || row.code
        const existing = await sequelize.query(
          `SELECT id FROM stock_register
           WHERE plant_id = :plantId
             AND lower(part_number) = lower(:code)
             AND make IS NULL
             AND manufacturer IS NULL
             AND deleted_at IS NULL
           ORDER BY created_at ASC
           LIMIT 1`,
          {
            replacements: { plantId: row.plantId, code: row.code },
            type: sequelize.QueryTypes.SELECT,
            transaction,
          }
        )

        if (existing[0]) {
          await sequelize.query(
            `UPDATE stock_register
             SET current_stock = COALESCE(current_stock, 0) + :quantity,
                 description = COALESCE(NULLIF(description, ''), :description),
                 unit = COALESCE(NULLIF(unit, ''), :unit),
                 last_updated = NOW(),
                 updated_at = NOW()
             WHERE id = :id`,
            {
              replacements: {
                id: existing[0].id,
                quantity,
                description,
                unit: row.unit || null,
              },
              transaction,
            }
          )
          continue
        }

        await sequelize.query(
          `INSERT INTO stock_register
             (id, plant_id, part_number, description, unit, current_stock, last_updated, created_at, updated_at)
           VALUES
             (:id, :plantId, :code, :description, :unit, :quantity, NOW(), NOW(), NOW())`,
          {
            replacements: {
              id: crypto.randomUUID(),
              plantId: row.plantId,
              code: row.code,
              description,
              unit: row.unit || null,
              quantity,
            },
            transaction,
          }
        )
      }
    })
  },

  async down() {},
}
