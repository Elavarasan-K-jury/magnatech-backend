'use strict';

/**
 * Deployment anchor (licence.md Milestone J — Level 2 "accident-proof").
 *
 * The licence key of THIS deployment's own licence is hard-coded here, next
 * to the enforcement code, instead of living only in MC/database state. A
 * copied or mis-pointed deployment (wrong MC, wrong device credential, stale
 * claims bundle) fails the anchor check and serves 403 LICENSE_KEY_MISMATCH
 * on every gated request.
 *
 * Boundary (licence.md §14.1): this protects against misconfiguration and
 * copy/paste accidents — NOT against an owner who edits this file. The owner
 * can always change their own source; that is documented, not defended.
 *
 * Per-client builds paste their `LIC-…` key (MC admin → Licenses) below:
 *   ANCHOR.LICENSE_KEY   — the client licence key ('' = anchor check off;
 *                          empty is only for dev / unprovisioned builds;
 *                          production refuses to boot with the guard active
 *                          and an empty anchor — see boot.js).
 *   ANCHOR.CREDENTIAL_ID — optional: pins this build to one device
 *                          credential (must equal DEVICE_CREDENTIAL_ID or
 *                          the boot self-check throws).
 */

const ANCHOR = {
  /** Client licence key, e.g. 'LIC-ACME-…' — '' = anchor check off. */
  LICENSE_KEY: '',
  /** Device credential id this build is bound to — '' = not pinned. */
  CREDENTIAL_ID: '',
};

/** True when an anchor key is configured (check engaged). */
const isConfigured = (anchor = ANCHOR) => Boolean(anchor && anchor.LICENSE_KEY);

/**
 * checkAnchor(anchor, claims) → null when OK, otherwise a reason string.
 *
 * - anchor not configured → null (dev / not yet provisioned).
 * - no claims (status-only transitional entry) → null: there is nothing to
 *   compare, the subscription path keeps its normal gating.
 * - claims present but without a licenseKey, or a different one → reason.
 */
const checkAnchor = (anchor = ANCHOR, claims = null) => {
  if (!isConfigured(anchor)) return null;
  if (!claims) return null;
  const key = claims.licenseKey ? String(claims.licenseKey) : null;
  if (!key) return 'claims_missing_license_key';
  if (key !== anchor.LICENSE_KEY) return 'license_key_mismatch';
  return null;
};

/**
 * reconcileAnchorFlag(entry, anchor) — recompute `entry.anchorMismatch` from
 * the CURRENT anchor config. Used on every Redis load: a persisted blob may
 * carry a flag written under an older/different anchor (or none at all), and
 * a stale flag must never outlive a refresh failure (it would lock the box
 * until MC comes back). Mutates + returns the entry.
 */
const reconcileAnchorFlag = (entry, anchor = ANCHOR) => {
  if (!entry) return entry;
  const reason = isConfigured(anchor) ? checkAnchor(anchor, entry.claims) : null;
  if (reason) entry.anchorMismatch = reason;
  else if (entry.anchorMismatch) delete entry.anchorMismatch;
  return entry;
};

module.exports = { ANCHOR, isConfigured, checkAnchor, reconcileAnchorFlag };
