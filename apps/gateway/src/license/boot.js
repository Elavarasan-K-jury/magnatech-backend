'use strict';

/**
 * Boot self-check (licence.md Milestone J) — runs once from init() BEFORE the
 * "guard disabled" early return, so a production box can never come up
 * silently unguarded or anchored to the wrong licence. All violations throw at
 * startup (fail-fast), never at request time.
 *
 * Rules:
 *   R1  production: LICENSE_GUARD_ENABLED must be explicitly 'true' or
 *       'false'. Unset/empty/anything-else is rejected — an empty default
 *       must not disable enforcement by accident.
 *   R2  production + guard active: ANCHOR.LICENSE_KEY in
 *       src/license/anchor.js must be filled in (per-client builds ship it).
 *   R3  ANCHOR.CREDENTIAL_ID, when set (any env), must equal
 *       DEVICE_CREDENTIAL_ID — catches a build pasted into the wrong
 *       deployment env.
 *
 * Non-production with an empty anchor stays permissive (live drill keeps
 * working); R3 still applies whenever a credential id is pinned.
 */

const assertBootRules = ({ env = process.env, nodeEnv = 'development', guard = {}, anchor = {} } = {}) => {
  const prod = nodeEnv === 'production';

  if (prod) {
    const raw = env.LICENSE_GUARD_ENABLED;
    if (raw === undefined || raw === null || !/^(true|false)$/i.test(String(raw).trim())) {
      throw new Error(
        "[license] LICENSE_GUARD_ENABLED must be explicitly 'true' or 'false' in production " +
          `(got ${raw === undefined || raw === null || String(raw).trim() === '' ? 'unset/empty' : JSON.stringify(String(raw))} — ` +
          'an implicit default would silently disable enforcement).'
      );
    }
    if (guard.active && !anchor.LICENSE_KEY) {
      throw new Error(
        "[license] Refusing to boot: production guard is active but src/license/anchor.js " +
          "ANCHOR.LICENSE_KEY is empty — paste this deployment's LIC-… key there."
      );
    }
  }

  if (anchor.CREDENTIAL_ID && anchor.CREDENTIAL_ID !== (env.DEVICE_CREDENTIAL_ID || '')) {
    throw new Error(
      `[license] Anchor ANCHOR.CREDENTIAL_ID (${anchor.CREDENTIAL_ID}) does not match ` +
        `DEVICE_CREDENTIAL_ID (${env.DEVICE_CREDENTIAL_ID || '<unset>'}) — this build is ` +
        'anchored to a different deployment.'
    );
  }

  return true;
};

module.exports = { assertBootRules };
