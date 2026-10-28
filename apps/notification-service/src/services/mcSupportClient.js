'use strict'

const { licenseGuard } = require('@aerospace/config')

/**
 * Server-to-server client: ERP notification-service → Master Controller.
 *
 * Uses the installation device credential (Authorization: Device <id>:<secret>)
 * — the same identity the licence guard uses — so MC resolves the customer
 * from the credential itself; the ERP JWT identity travels as display data
 * only (requesterName/Email), never as an authorization boundary.
 */

const TIMEOUT_MS = 20000

const mcBase = () => {
  const url = licenseGuard.urls && licenseGuard.urls[0]
  if (!url) return null
  if (!licenseGuard.credentialId || !licenseGuard.credentialSecret) return null
  return url
}

const callMc = async (method, path, payload) => {
  const base = mcBase()
  if (!base) {
    const error = new Error(
      'Support integration is not configured — set MASTER_CONTROLLER_URLS, DEVICE_CREDENTIAL_ID and DEVICE_CREDENTIAL_SECRET'
    )
    error.statusCode = 503
    throw error
  }

  let response
  try {
    response = await fetch(`${base}${path}`, {
      method,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Device ${licenseGuard.credentialId}:${licenseGuard.credentialSecret}`,
      },
      body: payload === undefined ? undefined : JSON.stringify(payload),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    })
  } catch (err) {
    const error = new Error(
      err.name === 'TimeoutError' || err.name === 'AbortError'
        ? 'Support service timed out — please retry'
        : 'Support service is unreachable — please retry'
    )
    error.statusCode = 504
    throw error
  }

  const text = await response.text()
  let body = null
  try {
    body = text ? JSON.parse(text) : null
  } catch (_) {
    /* non-JSON upstream — keep body null */
  }

  if (!response.ok) {
    const error = new Error(
      (body && (body.message || (body.error && body.error.message))) ||
        `Support request failed (${response.status})`
    )
    error.statusCode = response.status >= 500 ? 502 : response.status
    throw error
  }

  // MC envelope: { success, data, meta? }
  return { data: body ? body.data : null, meta: body ? body.meta : undefined }
}

module.exports = { callMc, isConfigured: () => Boolean(mcBase()) }
