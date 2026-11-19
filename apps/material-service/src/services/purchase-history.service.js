'use strict'

const { QueryTypes } = require('sequelize')
const sequelize = require('../config/database')
const { getPlantSqlFilter } = require('@aerospace/shared-utils')

function normalizePartNumbers(partNumbers) {
  return [...new Set(
    (Array.isArray(partNumbers) ? partNumbers : [partNumbers])
      .map((part) => String(part || '').trim())
      .filter(Boolean)
  )]
}

class PurchaseHistoryService {
  async findLastPurchases(partNumbers, { excludePoId = null } = {}) {
    const parts = normalizePartNumbers(partNumbers)
    if (!parts.length) return []

    const excludeClause = excludePoId ? 'AND po.id <> :excludePoId' : ''
    const plantScope = getPlantSqlFilter('po.plant_id')

    const rows = await sequelize.query(
      `SELECT DISTINCT ON (LOWER(pol.part_number))
              pol.part_number AS "partNumber",
              po.id AS "poId",
              po.po_number AS "poNumber",
              po.po_date AS "poDate",
              pol.unit_price AS "unitPrice",
              pol.unit,
              pol.discount
       FROM purchase_order_lines pol
       JOIN purchase_orders po ON po.id = pol.purchase_order_id
       WHERE po.deleted_at IS NULL
         AND pol.deleted_at IS NULL
         AND po.status IN ('approved', 'closed')
         AND LOWER(pol.part_number) IN (:parts)
         ${excludeClause}${plantScope.clause}
       ORDER BY LOWER(pol.part_number), po.po_date DESC NULLS LAST, po.created_at DESC, pol.created_at DESC`,
      {
        replacements: {
          parts: parts.map((part) => part.toLowerCase()),
          ...(excludePoId ? { excludePoId } : {}),
          ...plantScope.replacements,
        },
        type: QueryTypes.SELECT,
      }
    )

    return rows.map((row) => ({
      partNumber: row.partNumber,
      poId: row.poId,
      poNumber: row.poNumber,
      poDate: row.poDate,
      unitPrice: row.unitPrice == null ? null : Number(row.unitPrice),
      unit: row.unit || null,
      discount: row.discount == null ? null : Number(row.discount),
    }))
  }
}

const purchaseHistoryService = new PurchaseHistoryService()

module.exports = { purchaseHistoryService, PurchaseHistoryService }
