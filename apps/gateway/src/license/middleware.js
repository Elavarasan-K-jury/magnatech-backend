'use strict';

/**
 * The licence guard (licence.md §4/§6b).
 *
 * Order inside the middleware:
 *   1. active? exempt path? → pass through untouched (disabled mode is a no-op)
 *   2. fetch verified verdict (memory → Redis → MC refresh)
 *   3. locked → 403 LICENSE_* (+ metrics + audit ship)
 *   4. plan-feature gate → 403 LICENCE_FEATURE_NOT_ENTITLED
 *   5. seat gate (when LICENSE_SEAT_ENFORCE) → 403 LICENCE_SEAT_LIMIT
 *   6. seat touch (sliding expiry for active users) → next()
 *
 * Fail-closed: no trustworthy verdict at all → 503 LICENSE_UNAVAILABLE
 * (production semantics — licence.md §4 profiles).
 */

const { config } = require('../config');
const store = require('./store');
const seats = require('./seats');
const audit = require('./audit');
const metrics = require('./metrics');
const features = require('./features');
const { evaluate, CODES } = require('./evaluate');

// GAP-1 hardening: set on every invocation so status.js can PROVE the guard is
// actually mounted in the request pipeline (server.js registers the status
// route AFTER `app.use(licence.middleware)`, so a status request traverses
// this middleware first). Commenting out that `app.use` line surfaces as
// `enforced:false` on /license/status instead of a silent pass-through.
let wired = false;
const isWired = () => wired;
/** Test helper — resets the mount proof between cases. */
const resetWired = () => {
  wired = false;
};

// Hardcoded allowlist — NOT env-overridable (licence.md §7a: a config edit
// must never be able to widen what the guard skips).
const EXACT_EXEMPT = new Set([
  '/api/v1/health',
  '/api/v1/license/status',
  '/metrics',
  '/api-docs',
  '/api-docs.json',
]);
const PREFIX_EXEMPT = ['/api-docs/'];

const isExempt = (path, method) => {
  if (method === 'OPTIONS') return true; // CORS preflight
  if (EXACT_EXEMPT.has(path)) return true;
  if (PREFIX_EXEMPT.some((p) => path.startsWith(p))) return true;
  // Logout only destroys the caller's session — never grants data, and the
  // status page relies on it for clean UI teardown while locked.
  if (method === 'POST' && path === '/api/v1/auth/logout') return true;
  return false;
};

const deny = (res, status, code, message, extra = {}) => {
  metrics.recordBlock(code);
  return res.status(status).json({ success: false, code, message, ...extra });
};

const licenseMiddleware = (req, res, next) => {
  wired = true; // mount proof for status.js (GAP-1)
  const guard = config.licenseGuard;
  if (!guard.active) return next();

  const path = req.path || req.url || '';
  if (req.method === 'POST' && path === '/api/v1/auth/logout') {
    seats.release(req).catch(() => undefined); // free the seat, then pass through
  }
  if (isExempt(path, req.method)) return next();

  (async () => {
    const entry = await store.get();

    if (!entry) {
      // Fail-closed: no cache, MC unreachable, production semantics.
      audit.record({ code: CODES.UNAVAILABLE, path, method: req.method, state: 'unreachable' });
      return deny(res, 503, CODES.UNAVAILABLE, 'Licence service is unavailable. Please retry shortly or contact your administrator.');
    }

    const verdict = evaluate(entry);
    metrics.recordVerdict(verdict);
    if (config.licenseGuard.active) metrics.setBreakerOpen(require('./client').getClient().breakerOpen());

    if (!verdict.valid) {
      audit.record({
        code: verdict.code,
        reason: verdict.reason,
        path,
        method: req.method,
        state: verdict.state,
        installationId: entry.installationId,
        licenseId: verdict.licenseId,
        customerId: entry.claims ? entry.claims.customerId : null,
      });
      const message =
        verdict.code === CODES.EXPIRED
          ? 'Your subscription has expired. Please renew to continue — contact your administrator.'
          : verdict.code === CODES.REVOKED
            ? 'This installation has been deactivated. Contact your vendor.'
            : verdict.code === CODES.SUSPENDED
              ? verdict.reason === 'account_suspended'
                ? 'This account has been suspended. Contact your vendor or your administrator.'
                : 'This subscription is suspended. Contact your administrator.'
              : verdict.code === CODES.KEY_MISMATCH
                ? 'Licence key mismatch — this deployment is running the wrong licence. Contact your vendor.'
                : 'Licence verification failed. Contact your administrator.';
      return deny(res, 403, verdict.code, message, { state: verdict.state, reason: verdict.reason, expiresAt: verdict.expiresAt, graceUntil: verdict.graceUntil });
    }

    // --- plan feature gate (null features = gating off)
    const gate = features.check(path, verdict.features);
    if (gate && !gate.ok) {
      metrics.featureBlock();
      audit.record({ code: 'LICENCE_FEATURE_NOT_ENTITLED', requiredFeature: gate.required, path, method: req.method, state: verdict.state });
      return deny(res, 403, 'LICENCE_FEATURE_NOT_ENTITLED', 'This module is not included in your plan.', { requiredFeature: gate.required });
    }

    // --- seat gate + sliding touch
    if (guard.seatEnforce) {
      const limit = verdict.seats > 0 ? verdict.seats : null;
      const result = await seats.checkAndTouch(req, limit);
      if (!result.ok) {
        metrics.seatBlock();
        audit.record({ code: 'LICENCE_SEAT_LIMIT', path, method: req.method, state: verdict.state, seats: result.count, limit: result.limit });
        return deny(res, 403, 'LICENCE_SEAT_LIMIT', `All ${result.limit} seats are in use. Sign out elsewhere or contact your administrator.`, { seats: { used: result.count, limit: result.limit } });
      }
    }

    return next();
  })().catch((err) => {
    console.error('[license] guard error (failing closed):', err.message);
    return deny(res, 503, CODES.UNAVAILABLE, 'Licence verification could not be completed.');
  });
};

module.exports = { licenseMiddleware, isWired, resetWired, isExempt, EXACT_EXEMPT };
