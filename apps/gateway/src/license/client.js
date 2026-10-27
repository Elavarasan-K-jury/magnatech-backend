'use strict';

/**
 * HTTP client for the Master Controller device API.
 *
 * - Auth: `Authorization: Device <credentialId>:<secret>` (never logged).
 * - Failover: MASTER_CONTROLLER_URLS is an ordered list; network-level
 *   failures walk to the next endpoint.
 * - Circuit breaker: N consecutive hard failures open the circuit for a
 *   cooldown (requests fail fast instead of stalling on a dead MC); a
 *   half-open probe decides when to close again.
 * - TLS: when LICENSE_STRICT_TLS is on, only the pinned CA/cert is trusted.
 * - 401/403 from MC = credential revoked/deactivated → `rejected` marker
 *   (a config/entitlement answer, NOT a network failure).
 */

const fs = require('fs');
const https = require('https');
const axios = require('axios');
const { config } = require('../config');

const DEVICE_TIMEOUT_MS = 5000;
const BREAKER_THRESHOLD = 3;
const BREAKER_COOLDOWN_MS = 30_000;

const g = () => config.licenseGuard;

const resolveAgent = () => {
  const guard = g();
  if (!guard.strictTls) return undefined;
  let pem = guard.caPin || '';
  if (pem && !pem.includes('-----BEGIN')) {
    try {
      pem = fs.readFileSync(pem, 'utf8');
    } catch (err) {
      throw new Error(`[license] LICENSE_MC_CA file unreadable: ${err.message}`);
    }
  }
  if (!pem) {
    throw new Error('[license] LICENSE_STRICT_TLS=true requires LICENSE_MC_CA (PEM or file path)');
  }
  return new https.Agent({ ca: pem, rejectUnauthorized: true });
};

class McClient {
  constructor({ urls, credentialId, credentialSecret, agent }) {
    this.urls = urls;
    this.credentialId = credentialId;
    this.credentialSecret = credentialSecret;
    this.agent = agent;
    this.failures = 0;
    this.openUntil = 0;
    this.http = axios.create({
      timeout: DEVICE_TIMEOUT_MS,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  breakerOpen() {
    return Date.now() < this.openUntil;
  }

  noteFailure() {
    this.failures += 1;
    if (this.failures >= BREAKER_THRESHOLD) {
      this.openUntil = Date.now() + BREAKER_COOLDOWN_MS;
      this.failures = 0;
      console.warn('[license] circuit breaker OPEN — MC unreachable, cooldown %sms', BREAKER_COOLDOWN_MS);
    }
  }

  noteSuccess() {
    this.failures = 0;
    this.openUntil = 0;
  }

  /** Walks configured URLs on network errors; returns first success. */
  async request(method, path, data = undefined) {
    if (this.breakerOpen()) {
      const err = new Error('license circuit breaker open');
      err.code = 'E_CIRCUIT_OPEN';
      throw err;
    }

    let lastErr = null;
    for (const base of this.urls) {
      try {
        const resp = await this.http.request({
          method,
          url: `${base}${path}`,
          data,
          httpsAgent: this.agent,
          headers: {
            Authorization: `Device ${this.credentialId}:${this.credentialSecret}`,
          },
        });
        this.noteSuccess();
        return resp.data;
      } catch (err) {
        const status = err.response && err.response.status;
        if (status === 401 || status === 403) {
          // Credential revoked / installation deactivated — authoritative.
          const rejected = new Error('MC rejected device credential');
          rejected.code = 'E_DEVICE_REJECTED';
          rejected.status = status;
          this.noteSuccess(); // MC itself answered — circuit is healthy
          throw rejected;
        }
        lastErr = err;
        // 4xx (other) won't improve on another host — surface immediately.
        if (status && status >= 400 && status < 500) break;
      }
    }
    this.noteFailure();
    const err = new Error(`MC unreachable: ${(lastErr && lastErr.message) || 'no endpoints'}`);
    err.code = 'E_MC_UNREACHABLE';
    err.cause = lastErr;
    throw err;
  }

  signingKey() {
    return this.request('GET', '/api/device/signing-key');
  }

  subscriptionStatus() {
    return this.request('GET', '/api/device/subscription-status');
  }

  /** Mint/reuse a renewal pay link (ERP /license renew — status.js sibling). */
  renewLink(payload) {
    return this.request('POST', '/api/device/renew-link', payload);
  }

  refresh(licenseId) {
    return this.request('POST', `/api/device/licenses/${licenseId}/refresh`);
  }

  /** Fire-and-forget audit shipping (licence.md §7a). */
  postAudit(payload) {
    return this.request('POST', '/api/device/audit', payload);
  }
}

let singleton = null;

const getClient = () => {
  if (singleton) return singleton;
  const guard = g();
  singleton = new McClient({
    urls: guard.urls,
    credentialId: guard.credentialId,
    credentialSecret: guard.credentialSecret,
    agent: resolveAgent(),
  });
  return singleton;
};

/** Test hook — inject a client. */
const setClient = (client) => {
  singleton = client;
};

module.exports = { McClient, getClient, setClient, DEVICE_TIMEOUT_MS };
