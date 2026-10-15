'use strict'

/**
 * Express middleware: clamp/normalize list-pagination query params.
 *
 * Guards every GET list endpoint against unbounded pages — `?limit=9999999`
 * would otherwise fetch (and AES-decrypt) the whole table and can OOM the
 * service once tables grow to millions of rows.
 *
 * Rules:
 *   limit  -> integer in [1, MAX_LIMIT]; invalid/missing -> removed, so the
 *             service's own default (50/100) applies
 *   page   -> integer >= 1; invalid/missing -> removed (service default: 1)
 */

const MAX_LIMIT = 200

function clampQueryLimits(req, res, next) {
  const q = req.query
  if (q && typeof q === 'object') {
    if ('limit' in q) {
      const n = parseInt(q.limit, 10)
      if (Number.isFinite(n) && n >= 1) q.limit = String(Math.min(n, MAX_LIMIT))
      else delete q.limit
    }
    if ('page' in q) {
      const p = parseInt(q.page, 10)
      if (Number.isFinite(p) && p >= 1) q.page = String(p)
      else delete q.page
    }
  }
  next()
}

module.exports = { clampQueryLimits, MAX_LIMIT }
