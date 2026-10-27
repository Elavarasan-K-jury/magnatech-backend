'use strict';

/**
 * Pure licence evaluation — no I/O, no config, fully unit-testable.
 *
 * Mirrors the Master Controller's license-engine rules for CACHED material:
 *  - revoked / suspended beat everything (signed into claims by MC),
 *  - expiry is honoured through `graceUntil` (MC signs
 *    min(expiresAt + graceDays, issuedAt + offlineMaxDays)),
 *  - a claim without expiry (null) stays valid until MC says otherwise.
 *
 * Entry shapes accepted:
 *  { source:'claims',  claims, subscriptionStatus }
 *  { source:'status',            subscriptionStatus }
 *  { rejected: true }                         ← MC rejected our credential
 */

const CODES = {
  REVOKED: 'LICENSE_REVOKED',
  SUSPENDED: 'LICENSE_SUSPENDED',
  EXPIRED: 'LICENSE_EXPIRED',
  UNAVAILABLE: 'LICENSE_UNAVAILABLE',
  KEY_MISMATCH: 'LICENSE_KEY_MISMATCH',
};

const nowSec = () => Math.floor(Date.now() / 1000);
const toSec = (v) => (v ? Math.floor(new Date(v).getTime() / 1000) : null);

const locked = (code, reason, extra = {}) => ({
  valid: false,
  state: 'locked',
  code,
  reason,
  ...extra,
});

const pass = (state, extra = {}) => ({
  valid: true,
  state,
  code: null,
  reason: null,
  ...extra,
});

/** Subscription-only evaluation (installation has no linked license yet). */
const evaluateSubscription = (subscriptionStatus, now = nowSec()) => {
  const sub = subscriptionStatus && subscriptionStatus.subscription;
  const ent = (subscriptionStatus && subscriptionStatus.entitlement) || null;
  const license = (subscriptionStatus && subscriptionStatus.license) || null;
  // Account-level suspension (MC Milestone K) outranks every per-subscription
  // state so the device sees reason account_suspended.
  const accountSuspended = Boolean(subscriptionStatus && subscriptionStatus.accountSuspended);

  if (!sub) {
    const bare = { features: null, seats: 1, subscription: null, license: null, entitlement: ent };
    if (accountSuspended) return locked(CODES.SUSPENDED, 'account_suspended', bare);
    return locked(CODES.EXPIRED, 'no_subscription', bare);
  }

  const common = {
    expiresAt: toSec(sub.expiryDate),
    graceUntil: null,
    inGrace: false,
    subscription: sub,
    license,
    features: ent ? ent.features : null,
    seats: ent && ent.seats > 0 ? ent.seats : 1,
    edition: ent ? ent.edition : null,
    subscriptionId: sub.id,
    licenseId: license ? license.id : null,
  };

  if (accountSuspended) return locked(CODES.SUSPENDED, 'account_suspended', common);

  if (sub.status === 'paused') return locked(CODES.SUSPENDED, 'subscription_paused', common);
  if (sub.status === 'canceled') return locked(CODES.EXPIRED, 'subscription_canceled', common);
  if (sub.status === 'pending') return locked(CODES.EXPIRED, 'subscription_not_active', common);
  if (sub.status === 'expired') return locked(CODES.EXPIRED, 'subscription_expired', common);

  const expiresAt = common.expiresAt;
  if (expiresAt) {
    const graceDays = Number(sub.gracePeriodDays) > 0 ? Number(sub.gracePeriodDays) : 0;
    const graceUntil = expiresAt + graceDays * 86400;
    common.graceUntil = graceUntil;
    if (now > graceUntil) return locked(CODES.EXPIRED, 'past_grace', common);
    if (now > expiresAt) return pass('grace', { ...common, inGrace: true });
  } else if (sub.status === 'past_due') {
    return locked(CODES.EXPIRED, 'past_due', common);
  }

  return pass('normal', common);
};

/** Claims-based evaluation (signed + signature-verified before we get here). */
const evaluateClaims = (claims, now = nowSec()) => {
  const ent = { features: claims.features ?? null, seats: claims.seats > 0 ? claims.seats : 1, edition: claims.edition ?? null };

  const common = {
    expiresAt: claims.expiresAt ?? null,
    graceUntil: claims.graceUntil ?? null,
    inGrace: false,
    subscriptionId: claims.subscriptionId ? Number(claims.subscriptionId) : null,
    licenseId: claims.licenseId ? Number(claims.licenseId) : null,
    features: ent.features,
    seats: ent.seats,
    edition: ent.edition,
    licenseKey: claims.licenseKey ?? null,
    status: claims.status,
  };

  // Account-level suspension (Milestone K): checked before any per-licence
  // status so the reason tells the operator what actually happened.
  if (claims.accountSuspended) return locked(CODES.SUSPENDED, 'account_suspended', common);

  if (claims.status === 'revoked') return locked(CODES.REVOKED, 'license_revoked', common);
  if (claims.status === 'suspended') return locked(CODES.SUSPENDED, 'license_suspended', common);
  // MC signs graceUntil=0 for any non-active licence (no offline allowance) —
  // an explicitly expired licence is locked immediately, it never rides the
  // time-based grace branch below (0 is falsy and would fall through).
  if (claims.status === 'expired') return locked(CODES.EXPIRED, 'license_expired', common);

  if (common.expiresAt) {
    if (common.graceUntil && now > common.graceUntil) {
      return locked(CODES.EXPIRED, 'past_grace', common);
    }
    if (now > common.expiresAt) return pass('grace', { ...common, inGrace: true });
  }

  return pass('normal', common);
};

/**
 * evaluate(entry, nowSec?) → verdict
 * `entry.rejected` (credential revoked at MC) always locks.
 * `entry.anchorMismatch` (deployment anchor — Milestone J) locks next: the
 * signed claims belong to a different licence than this build ships with.
 */
const evaluate = (entry, now = nowSec()) => {
  if (!entry) return locked(CODES.UNAVAILABLE, 'no_cache', { features: null, seats: 1 });
  if (entry.rejected) return locked(CODES.REVOKED, 'credential_revoked', { features: null, seats: 1 });
  if (entry.anchorMismatch) {
    return locked(CODES.KEY_MISMATCH, `anchor_${entry.anchorMismatch}`, { features: null, seats: 1 });
  }

  if (entry.source === 'claims' && entry.claims) {
    return evaluateClaims(entry.claims, now);
  }
  if (entry.subscriptionStatus) {
    return evaluateSubscription(entry.subscriptionStatus, now);
  }
  return locked(CODES.UNAVAILABLE, 'empty_cache', { features: null, seats: 1 });
};

module.exports = { evaluate, evaluateClaims, evaluateSubscription, CODES, nowSec, toSec };
