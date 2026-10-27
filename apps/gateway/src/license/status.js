'use strict';

/**
 * GET /api/v1/license/status — public, always reachable (even when locked).
 * Powers the frontend status page + grace banner; NEVER exposes device
 * credentials or raw signature material.
 */

const { config } = require('../config');
const store = require('./store');
const seats = require('./seats');
const { evaluate } = require('./evaluate');
const { isWired } = require('./middleware');
const { getClient } = require('./client');

const iso = (sec) => (sec ? new Date(sec * 1000).toISOString() : null);

const publicView = (entry, verdict, seatInfo) => {
  const subStatus = entry && entry.subscriptionStatus;
  const sub = (subStatus && subStatus.subscription) || (verdict && verdict.subscription) || null;
  const license = (subStatus && subStatus.license) || null;

  let mcReachable = null;
  try {
    mcReachable = config.licenseGuard.active ? !getClient().breakerOpen() : null;
  } catch (_) {
    mcReachable = null;
  }

  return {
    // Mount proof (GAP-1): only claim enforcement when the guard middleware
    // actually ran for this request — `app.use(licence.middleware)` commented
    // out in server.js reports enforced:false, which the frontend turns into
    // the "enforcement disabled" screen + a public-report to MC.
    enforced: isWired(),
    valid: Boolean(verdict && verdict.valid),
    state: verdict ? verdict.state : 'unknown',
    code: verdict ? verdict.code : null,
    reason: verdict ? verdict.reason : null,
    inGrace: Boolean(verdict && verdict.inGrace),
    expiresAt: verdict ? iso(verdict.expiresAt) : null,
    graceUntil: verdict ? iso(verdict.graceUntil) : null,
    features: verdict ? verdict.features : null,
    edition: verdict ? verdict.edition : null,
    seats: seatInfo,
    installationId: entry ? entry.installationId : null,
    lastRefreshAt: entry ? new Date(entry.fetchedAt).toISOString() : null,
    mcReachable,
    subscription: sub
      ? {
          status: sub.status,
          expiryDate: sub.expiryDate ? new Date(sub.expiryDate).toISOString() : null,
          plan: sub.plan || null,
          inGrace: Boolean(sub.inGrace),
        }
      : null,
    license: license
      ? { status: license.status, expiresAt: license.expiresAt ? new Date(license.expiresAt).toISOString() : null }
      : null,
    // Renewal guidance from MC (online-payments switch + contact) — drives the
    // "contact admin" messaging when checkout is off. Absent = unknown.
    renewal: (subStatus && subStatus.renewal) || null,
    portalUrl: config.licenseGuard.portalUrl || null,
  };
};

const statusHandler = async (req, res) => {
  const guard = config.licenseGuard;

  if (!guard.active) {
    return res.status(200).json({
      success: true,
      data: { enforced: false, valid: true, state: 'disabled', code: null, portalUrl: null },
    });
  }

  try {
    if (req.query && req.query.refresh === '1') {
      await store.forceRefresh().catch(() => undefined);
    }
    const entry = await store.get();
    if (!entry) {
      return res.status(200).json({
        success: true,
        data: {
          enforced: isWired(),
          valid: false,
          state: 'unreachable',
          code: 'LICENSE_UNAVAILABLE',
          reason: 'mc_unreachable_no_cache',
          portalUrl: guard.portalUrl || null,
        },
      });
    }

    const verdict = evaluate(entry);

    let seatInfo = null;
    if (verdict.seats > 0) {
      seatInfo = {
        limit: verdict.seats,
        used: guard.seatEnforce ? await seats.countNow() : null,
        enforced: Boolean(guard.seatEnforce),
      };
    }

    return res.status(200).json({ success: true, data: publicView(entry, verdict, seatInfo) });
  } catch (err) {
    console.error('[license] status error:', err.message);
    return res.status(200).json({
      success: true,
      data: {
        enforced: isWired(),
        valid: false,
        state: 'unreachable',
        code: 'LICENSE_UNAVAILABLE',
        reason: 'status_error',
        portalUrl: guard.portalUrl || null,
      },
    });
  }
};

module.exports = { statusHandler, publicView };
