'use strict';

/**
 * Verdict store — memory-first cache with best-effort Redis persistence.
 *
 * - Refresh loop (60s ± jitter) pulls signing-key + subscription-status +
 *   signed claims from the Master Controller (single-flight: concurrent
 *   triggers coalesce into one upstream call).
 * - Claims signatures are verified on fetch AND on every load from Redis —
 *   tampered cache data (licence.md §2) fails closed.
 * - MC outage: previous verdict keeps serving until the signed graceUntil
 *   (MC's bounded offline window). No cache at all → null → fail-closed.
 * - Redis down: memory fallback (single-instance correct; multi-instance
 *   degrades to per-node refresh — never a user-facing outage).
 */

const { getRedisClient } = require('@aerospace/shared-utils');
const { readFile } = require('fs').promises;
const { config } = require('../config');
const { getClient } = require('./client');
const { verifyClaims } = require('./verify-claims');
const { nowSec } = require('./evaluate');
const { ANCHOR, isConfigured, checkAnchor, reconcileAnchorFlag } = require('./anchor');
const metrics = require('./metrics');

const REDIS_KEY = 'aerospace:license:entry:v1';
const REDIS_TTL_S = 600;
const IO_TIMEOUT_MS = 800;

const guard = () => config.licenseGuard;

/* ------------------------------------------------------------------ memory */
let memory = null; // verified entry
let pinnedKey = null; // { keyId, publicKey } from MC signing-key
let refreshInFlight = null;
let timer = null;

/* ------------------------------------------------------------------ redis */
const withTimeout = (promise, ms) =>
  Promise.race([promise, new Promise((_, reject) => setTimeout(() => reject(new Error('redis timeout')), ms))]);

const redisGet = async () => {
  try {
    const raw = await withTimeout(getRedisClient(guard().redisUrl).get(REDIS_KEY), IO_TIMEOUT_MS);
    return raw ? JSON.parse(raw) : null;
  } catch (_) {
    return null;
  }
};

const redisSet = async (entry) => {
  try {
    await withTimeout(
      getRedisClient(guard().redisUrl).set(REDIS_KEY, JSON.stringify(entry), 'EX', REDIS_TTL_S),
      IO_TIMEOUT_MS
    );
  } catch (_) {
    /* best effort — memory still serves this node */
  }
};

/* -------------------------------------------------------------- signing key */
const fetchSigningKey = async () => {
  const resp = await getClient().signingKey();
  const data = resp && resp.data !== undefined ? resp.data : resp;
  if (!data || !data.publicKey) throw new Error('MC signing-key missing publicKey');
  pinnedKey = { keyId: data.keyId, publicKey: data.publicKey };
  return pinnedKey;
};

const ensurePinnedKey = async () => (pinnedKey ? pinnedKey : fetchSigningKey());

/**
 * Verify claims against the pinned key; on key rotation (MC restarted with a
 * new key) refetch once and retry with the new key.
 */
const verifyWithPin = async (claims, signature) => {
  const key = await ensurePinnedKey();
  if (verifyClaims(claims, signature, key.publicKey)) return true;
  if (claims && claims.keyId && claims.keyId !== key.keyId) {
    const fresh = await fetchSigningKey();
    return verifyClaims(claims, signature, fresh.publicKey);
  }
  return false;
};

/* ----------------------------------------------------------------- refresh */
const buildEntry = (payload) => {
  const entry = {
    fetchedAt: Date.now(),
    source: payload.source,
    claims: payload.claims || null,
    signature: payload.signature || null,
    subscriptionStatus: payload.subscriptionStatus || null,
    installationId: payload.installationId || null,
    rejected: Boolean(payload.rejected),
  };
  // Deployment anchor (Milestone J): flag entries whose signed licenceKey
  // doesn't match the build's hard-coded anchor — evaluate() turns the flag
  // into 403 LICENSE_KEY_MISMATCH. Re-checked on every Redis load.
  if (isConfigured(ANCHOR)) {
    const reason = checkAnchor(ANCHOR, entry.claims);
    if (reason) entry.anchorMismatch = reason;
  }
  return entry;
};

/**
 * Air-gapped mode (#35): verdicts come from a signed claims bundle file
 * (issued by MC) instead of HTTP. Signature is verified against the bundle's
 * embedded Ed25519 public key; a missing/tampered file fails the refresh and
 * leaves the previous verdict (or fail-closed) in place.
 */
const doAirgapRefresh = async (bundlePath) => {
  const raw = await readFile(bundlePath, 'utf8');
  const bundle = JSON.parse(raw);
  if (bundle.format !== 'mc-airgap-v1' || !bundle.claims || !bundle.signature || !bundle.publicKey) {
    const err = new Error('airgap bundle has unexpected format');
    err.code = 'E_BAD_SIGNATURE';
    throw err;
  }
  if (!verifyClaims(bundle.claims, bundle.signature, bundle.publicKey)) {
    const err = new Error('airgap bundle signature failed verification');
    err.code = 'E_BAD_SIGNATURE';
    throw err;
  }
  const entry = buildEntry({
    source: 'airgap',
    claims: bundle.claims,
    signature: bundle.signature,
    subscriptionStatus: bundle.subscriptionStatus || null,
    installationId: bundle.claims.installationId,
  });
  memory = entry;
  await redisSet(entry);
  metrics.recordRefresh('success');
  metrics.setMcUp(true); // file mode: "up" = bundle readable + valid
  return entry;
};

const doRefresh = async () => {
  const airgapPath = guard().airgapFile;
  if (airgapPath) return doAirgapRefresh(airgapPath);

  const client = getClient();
  const subResp = await client.subscriptionStatus();
  const subscriptionStatus = (subResp && subResp.data !== undefined ? subResp.data : subResp) || null;

  // Credential revoked at MC (installation deactivated) — authoritative lock.
  // (401/403 surfaces from client as E_DEVICE_REJECTED; normal path below.)

  const licenseId = subscriptionStatus && subscriptionStatus.license && subscriptionStatus.license.id;
  let entry;

  if (licenseId) {
    const refreshResp = await client.refresh(licenseId);
    const body = (refreshResp && refreshResp.data !== undefined ? refreshResp.data : refreshResp) || {};
    const ok = await verifyWithPin(body.claims, body.signature);
    if (!ok) {
      const err = new Error('signed claims failed verification');
      err.code = 'E_BAD_SIGNATURE';
      throw err;
    }
    entry = buildEntry({
      source: 'claims',
      claims: body.claims,
      signature: body.signature,
      subscriptionStatus,
      installationId: body.claims.installationId,
    });
  } else {
    entry = buildEntry({ source: 'status', subscriptionStatus });
  }

  memory = entry;
  await redisSet(entry);
  metrics.recordRefresh('success');
  metrics.setMcUp(true);
  return entry;
};

const refresh = () => {
  if (refreshInFlight) return refreshInFlight;
  refreshInFlight = (async () => {
    try {
      return await doRefresh();
    } catch (err) {
      if (err.code === 'E_DEVICE_REJECTED') {
        // MC answered: credential is dead. Lock immediately, keep retrying
        // at the normal cadence (a re-issued credential recovers by itself).
        memory = buildEntry({ source: 'status', rejected: true, subscriptionStatus: null });
        await redisSet(memory);
        return memory;
      }
      // Network/breaker/signature failure → keep serving the previous verdict
      // (bounded by signed graceUntil — evaluated on every read).
      console.warn('[license] refresh failed:', err.message);
      return memory;
    } finally {
      refreshInFlight = null;
    }
  })();
  return refreshInFlight;
};

/* -------------------------------------------------------------------- read */
/**
 * Returns a verified entry (memory → Redis → refresh). Null = nothing
 * trustworthy → caller fails closed.
 * Claims are re-verified on Redis loads; a tampered blob triggers one
 * refresh attempt, then fail-closed.
 */
const get = async ({ allowRefresh = true } = {}) => {
  if (memory) return memory;

  const persisted = await redisGet();
  // Anchor re-check on load (Milestone J): a blob written before the anchor
  // was configured — or by another deployment sharing this Redis — must be
  // recomputed against the CURRENT anchor (stale flags cleared too, so a
  // wrong-anchor window can't lock a corrected build until the next refresh).
  if (persisted) reconcileAnchorFlag(persisted, ANCHOR);
  if (persisted && persisted.source === 'claims' && persisted.claims) {
    const ok = await verifyWithPin(persisted.claims, persisted.signature).catch(() => false);
    if (ok) {
      memory = persisted;
      return memory;
    }
    console.warn('[license] Redis entry failed signature check — discarding (tamper?)');
  } else if (persisted && persisted.source === 'status') {
    // Unsigned snapshot: only as fresh as it was written.
    if (Date.now() - persisted.fetchedAt < REDIS_TTL_S * 1000) {
      memory = persisted;
      return memory;
    }
  }

  if (!allowRefresh) return null;
  return refresh();
};

/** Force an upstream refresh now (used by status "Retry" + interval). */
const forceRefresh = () => refresh();

/* ------------------------------------------------------------------- lifecycle */
const start = () => {
  if (!guard().active || timer) return;
  const jitter = Math.floor(Math.random() * 5000);
  const every = Math.max(5000, guard().refreshIntervalMs + jitter);
  timer = setInterval(() => {
    refresh().catch(() => undefined);
  }, every);
  if (timer.unref) timer.unref();
  // Warm start: pull (or load Redis) shortly after boot — non-blocking.
  setTimeout(() => {
    get().catch(() => undefined);
  }, 250 + jitter);
};

const stop = () => {
  if (timer) clearInterval(timer);
  timer = null;
};

/** Sync peek at the in-memory entry (health endpoint — never triggers I/O). */
const peek = () => memory;

/** Test hooks. */
const reset = () => {
  memory = null;
  pinnedKey = null;
  refreshInFlight = null;
  stop();
};
const setPinnedKey = (key) => {
  pinnedKey = key;
};

module.exports = { get, refresh, forceRefresh, start, stop, peek, reset, setPinnedKey, fetchSigningKey, buildEntry, REDIS_KEY, nowSec };
