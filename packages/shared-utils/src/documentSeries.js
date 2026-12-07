'use strict'

const { callInternalApi } = require('./internalApiClient')

const TTL_MS = 60 * 1000
const cache = new Map()

function settingsServiceUrl() {
  if (process.env.SETTINGS_SERVICE_URL) return process.env.SETTINGS_SERVICE_URL.replace(/\/$/, '')
  return `http://localhost:${process.env.SETTINGS_SERVICE_PORT || 4010}`
}

async function resolveDocumentSeries(moduleKey, fallback = '') {
  if (!moduleKey) return fallback
  const cached = cache.get(moduleKey)
  if (cached && cached.expiresAt > Date.now()) return cached.series

  try {
    const response = await callInternalApi(
      `${settingsServiceUrl()}/api/document-series/internal/${encodeURIComponent(moduleKey)}`
    )
    const series = response?.data?.series || fallback
    cache.set(moduleKey, { series, expiresAt: Date.now() + TTL_MS })
    return series
  } catch {
    if (cached) return cached.series
    return fallback
  }
}

module.exports = { resolveDocumentSeries }
