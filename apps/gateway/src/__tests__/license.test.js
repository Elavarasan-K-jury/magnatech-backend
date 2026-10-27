'use strict';

/**
 * Licence guard test suite (licence.md §12/§15).
 * Covers: evaluate truth table · signature verification · feature gating ·
 * middleware block/pass/exempt/fail-closed · store refresh outcomes.
 */

const crypto = require('crypto');

// --- env MUST be set before any config module is required ------------------
process.env.LICENSE_GUARD_ENABLED = 'true';
process.env.MASTER_CONTROLLER_URLS = 'http://mc.test:8001';
process.env.DEVICE_CREDENTIAL_ID = 'cred_test';
process.env.DEVICE_CREDENTIAL_SECRET = 'secret_test';
process.env.LICENSE_AUDIT_ENABLED = 'false';
process.env.LICENSE_SEAT_ENFORCE = 'false';

jest.mock('../license/audit', () => ({ record: jest.fn(), flush: jest.fn(), stop: jest.fn() }));
jest.mock('../license/client', () => ({
  getClient: jest.fn(() => ({ breakerOpen: () => false, postAudit: jest.fn(), refresh: jest.fn(), subscriptionStatus: jest.fn(), signingKey: jest.fn() })),
  setClient: jest.fn(),
  McClient: class {},
}));
jest.mock('@aerospace/shared-utils', () => {
  const actual = jest.requireActual('@aerospace/shared-utils');
  return {
    ...actual,
    getRedisClient: () => ({ get: async () => null, set: async () => 'OK', zscore: async () => null, zadd: async () => 1, zcard: async () => 0, zrem: async () => 0, zremrangebyscore: async () => 0, call: () => ({}) }),
  };
});

const { evaluate, evaluateClaims, evaluateSubscription, CODES } = require('../license/evaluate');
const { verifyClaims, canonicalJson } = require('../license/verify-claims');
const features = require('../license/features');
const store = require('../license/store');

const DAY = 86400;
const now = 1_800_000_000; // fixed epoch for deterministic tests

/* ============================================================ evaluate: claims */

const baseClaims = (over = {}) => ({
  v: 1,
  licenseId: '12',
  licenseKey: 'KEY-1',
  installationId: '7',
  installationUid: 'uid-7',
  customerId: '3',
  subscriptionId: '5',
  status: 'active',
  issuedAt: now - DAY,
  expiresAt: now + 30 * DAY,
  graceUntil: now + 37 * DAY,
  refreshAfter: now + 6 * DAY,
  keyId: 'k1',
  features: ['erp.quality', 'erp.production'],
  edition: 'enterprise',
  seats: 10,
  ...over,
});

describe('evaluateClaims', () => {
  test('active licence → normal pass', () => {
    const v = evaluateClaims(baseClaims(), now);
    expect(v).toMatchObject({ valid: true, state: 'normal', code: null, seats: 10 });
    expect(v.features).toEqual(['erp.quality', 'erp.production']);
  });

  test('past expiry but inside graceUntil → grace', () => {
    const v = evaluateClaims(baseClaims({ expiresAt: now - DAY, graceUntil: now + 6 * DAY }), now);
    expect(v).toMatchObject({ valid: true, state: 'grace', inGrace: true });
  });

  test('past graceUntil → expired', () => {
    const v = evaluateClaims(baseClaims({ expiresAt: now - 10 * DAY, graceUntil: now - DAY }), now);
    expect(v).toMatchObject({ valid: false, state: 'locked', code: CODES.EXPIRED });
  });

  test('revoked beats everything (even future expiry)', () => {
    const v = evaluateClaims(baseClaims({ status: 'revoked' }), now);
    expect(v).toMatchObject({ valid: false, code: CODES.REVOKED });
  });

  test('suspended beats everything', () => {
    const v = evaluateClaims(baseClaims({ status: 'suspended' }), now);
    expect(v).toMatchObject({ valid: false, code: CODES.SUSPENDED });
  });

  // Milestone K — a suspended ACCOUNT outranks every per-licence state.
  test('accountSuspended → locked account_suspended (outranks revoked/suspended/expired)', () => {
    for (const over of [{}, { status: 'revoked' }, { status: 'suspended' }, { status: 'expired' }]) {
      const v = evaluateClaims(baseClaims({ accountSuspended: true, ...over }), now);
      expect(v).toMatchObject({ valid: false, code: CODES.SUSPENDED, reason: 'account_suspended' });
    }
  });

  test('null expiry with active status stays valid', () => {
    const v = evaluateClaims(baseClaims({ expiresAt: null, graceUntil: null }), now);
    expect(v.valid).toBe(true);
  });

  test('null expiry but status=expired locks', () => {
    const v = evaluateClaims(baseClaims({ expiresAt: null, graceUntil: null, status: 'expired' }), now);
    expect(v).toMatchObject({ valid: false, code: CODES.EXPIRED });
  });

  // Regression (2026-10-21 live drill): MC signs graceUntil=0 for any
  // non-active licence. A claim with status=expired AND a past expiresAt must
  // lock immediately — it must never fall into the time-based grace branch
  // (0 is falsy → the old graceUntil guard was skipped → stuck in grace).
  test('status=expired with past expiresAt + graceUntil 0 locks (never falls into grace)', () => {
    const v = evaluateClaims(
      baseClaims({ status: 'expired', expiresAt: now - 10 * DAY, graceUntil: 0 }),
      now
    );
    expect(v).toMatchObject({ valid: false, state: 'locked', code: CODES.EXPIRED, reason: 'license_expired' });
  });
});

/* ====================================================== evaluate: subscription */

const subStatus = (over = {}) => ({
  subscription: {
    id: 5,
    status: 'active',
    expiryDate: new Date((now + 30 * DAY) * 1000).toISOString(),
    gracePeriodDays: 7,
    plan: { id: 1, code: 'pro', name: 'Pro' },
    ...over.sub,
  },
  entitlement: { features: null, edition: 'basic', seats: 5, ...over.ent },
  license: over.license === undefined ? null : over.license,
});

describe('evaluateSubscription (no linked license path)', () => {
  test('active sub → normal', () => {
    const v = evaluateSubscription(subStatus(), now);
    expect(v).toMatchObject({ valid: true, state: 'normal', seats: 5 });
  });

  test('paused → suspended', () => {
    const v = evaluateSubscription(subStatus({ sub: { status: 'paused' } }), now);
    expect(v.code).toBe(CODES.SUSPENDED);
  });

  test('canceled / pending / expired statuses → locked', () => {
    for (const status of ['canceled', 'pending', 'expired']) {
      expect(evaluateSubscription(subStatus({ sub: { status } }), now).valid).toBe(false);
    }
  });

  test('past expiry + grace → locked', () => {
    const v = evaluateSubscription(
      subStatus({ sub: { expiryDate: new Date((now - 30 * DAY) * 1000).toISOString() } }),
      now
    );
    expect(v.code).toBe(CODES.EXPIRED);
  });

  test('in grace → grace state', () => {
    const v = evaluateSubscription(
      subStatus({ sub: { expiryDate: new Date((now - DAY) * 1000).toISOString() } }),
      now
    );
    expect(v).toMatchObject({ valid: true, state: 'grace' });
  });

  test('no subscription at all → locked', () => {
    expect(evaluateSubscription({ subscription: null, license: null }, now).valid).toBe(false);
  });

  // Milestone K — account suspension outranks subscription state entirely.
  test('accountSuspended → account_suspended (before any sub state)', () => {
    const v = evaluateSubscription({ ...subStatus(), accountSuspended: true }, now);
    expect(v).toMatchObject({ valid: false, code: CODES.SUSPENDED, reason: 'account_suspended' });
  });

  test('accountSuspended + no subscription → account_suspended (not no_subscription)', () => {
    const v = evaluateSubscription({ subscription: null, license: null, accountSuspended: true }, now);
    expect(v).toMatchObject({ valid: false, code: CODES.SUSPENDED, reason: 'account_suspended' });
  });

  test('accountSuspended outranks expired subscription state', () => {
    const v = evaluateSubscription(
      {
        ...subStatus({ sub: { status: 'expired', expiryDate: new Date((now - 30 * DAY) * 1000).toISOString() } }),
        accountSuspended: true,
      },
      now
    );
    expect(v).toMatchObject({ valid: false, code: CODES.SUSPENDED, reason: 'account_suspended' });
  });
});

describe('evaluate (entry dispatch)', () => {
  test('null entry → LICENSE_UNAVAILABLE (fail-closed)', () => {
    expect(evaluate(null, now)).toMatchObject({ valid: false, code: CODES.UNAVAILABLE });
  });

  test('rejected credential → LICENSE_REVOKED', () => {
    expect(evaluate({ rejected: true }, now)).toMatchObject({ valid: false, code: CODES.REVOKED });
  });

  test('claims entry wins over snapshot', () => {
    const v = evaluate({ source: 'claims', claims: baseClaims(), subscriptionStatus: null }, now);
    expect(v.state).toBe('normal');
  });
});

/* ========================================================= signature verify */

describe('verify-claims (Ed25519 canonical)', () => {
  const { publicKey, privateKey } = crypto.generateKeyPairSync('ed25519');
  const pubPem = publicKey.export({ type: 'spki', format: 'pem' });

  const sign = (obj) =>
    crypto.sign(null, Buffer.from(canonicalJson(obj), 'utf8'), privateKey).toString('base64');

  test('valid signature passes', () => {
    const claims = baseClaims();
    expect(verifyClaims(claims, sign(claims), pubPem)).toBe(true);
  });

  test('tampered field fails', () => {
    const claims = baseClaims();
    const sig = sign(claims);
    const tampered = { ...claims, status: 'active', expiresAt: claims.expiresAt + 999999 };
    expect(verifyClaims(tampered, sig, pubPem)).toBe(false);
  });

  test('reordered keys still verify (canonicalisation)', () => {
    const claims = baseClaims();
    const reordered = Object.fromEntries(Object.entries(claims).reverse());
    expect(verifyClaims(reordered, sign(claims), pubPem)).toBe(true);
  });

  test('garbage inputs fail closed', () => {
    expect(verifyClaims(null, 'sig', pubPem)).toBe(false);
    expect(verifyClaims(baseClaims(), '', pubPem)).toBe(false);
    expect(verifyClaims(baseClaims(), 'AAAA', null)).toBe(false);
  });
});

/* ======================================================== feature gating */

describe('features gate', () => {
  test('gating OFF when plan features are null', () => {
    expect(features.check('/api/v1/quality/inspections', null)).toBeNull();
  });

  test('entitled path passes', () => {
    expect(features.check('/api/v1/quality/x', ['erp.quality'])).toEqual({ ok: true });
  });

  test('missing feature blocks', () => {
    expect(features.check('/api/v1/quality/x', ['erp.sales'])).toEqual({ ok: false, required: 'erp.quality' });
  });

  test('core paths never gated', () => {
    expect(features.check('/api/v1/auth/me', ['erp.sales'])).toBeNull();
    expect(features.check('/api/v1/health', ['erp.sales'])).toBeNull();
  });
});

/* ================================================================ middleware */

describe('license middleware', () => {
  let middleware;
  let mockRes;
  let next;
  // evaluate() inside middleware uses REAL time — build claim timestamps
  // relative to it (the fixed `now` above is only for pure-function tests).
  const rnow = Math.floor(Date.now() / 1000);

  const req = (path, method = 'GET', headers = {}) => ({ path, method, url: path, headers, query: {} });

  const makeRes = () => {
    const res = {
      statusCode: 200,
      body: null,
      status(code) {
        this.statusCode = code;
        return this;
      },
      json(payload) {
        this.body = payload;
        return this;
      },
    };
    return res;
  };

  beforeEach(() => {
    jest.resetModules();
    // Re-apply env after resetModules (other tests may have mutated env)
    process.env.LICENSE_GUARD_ENABLED = 'true';
    process.env.MASTER_CONTROLLER_URLS = 'http://mc.test:8001';
    process.env.DEVICE_CREDENTIAL_ID = 'cred_test';
    process.env.DEVICE_CREDENTIAL_SECRET = 'secret_test';
    process.env.LICENSE_SEAT_ENFORCE = 'false';
    process.env.LICENSE_AUDIT_ENABLED = 'false';

    jest.doMock('../license/store', () => ({
      get: jest.fn(),
      refresh: jest.fn(),
      forceRefresh: jest.fn(),
      start: jest.fn(),
      stop: jest.fn(),
      peek: () => null,
      reset: jest.fn(),
      setPinnedKey: jest.fn(),
      fetchSigningKey: jest.fn(),
    }));
    jest.doMock('../license/client', () => ({
      getClient: jest.fn(() => ({ breakerOpen: () => false, postAudit: jest.fn() })),
      setClient: jest.fn(),
      McClient: class {},
    }));
    jest.doMock('../license/audit', () => ({ record: jest.fn(), flush: jest.fn(), stop: jest.fn() }));

    middleware = require('../license/middleware');
    mockRes = makeRes();
    next = jest.fn();
  });

  const run = (r) =>
    new Promise((resolve) => {
      const res = makeRes();
      middleware.licenseMiddleware(r, res, () => {
        next();
        resolve({ passed: true, res });
      });
      // deny path resolves via res.status().json() — poll microtasks
      setImmediate(() => resolve({ passed: false, res }));
    });

  test('ACTIVE guard passes a valid normal verdict', async () => {
    require('../license/store').get.mockResolvedValue({
      source: 'claims',
      claims: baseClaims({
        expiresAt: rnow + 30 * DAY,
        graceUntil: rnow + 37 * DAY,
        features: ['erp.materials', 'erp.quality'],
      }),
      fetchedAt: Date.now(),
    });
    const { passed } = await run(req('/api/v1/materials/items'));
    expect(passed).toBe(true);
    expect(next).toHaveBeenCalled();
  });

  test('expired licence blocks login (403 LICENSE_EXPIRED)', async () => {
    require('../license/store').get.mockResolvedValue({
      source: 'claims',
      claims: baseClaims({ expiresAt: rnow - 40 * DAY, graceUntil: rnow - DAY }),
      fetchedAt: Date.now(),
    });
    const { res } = await run(req('/api/v1/auth/login', 'POST'));
    expect(res.statusCode).toBe(403);
    expect(res.body).toMatchObject({ success: false, code: 'LICENSE_EXPIRED' });
    expect(next).not.toHaveBeenCalled();
  });

  test('revoked blocks all paths', async () => {
    require('../license/store').get.mockResolvedValue({
      source: 'claims',
      claims: baseClaims({ status: 'revoked', expiresAt: rnow + 30 * DAY, graceUntil: rnow + 37 * DAY }),
      fetchedAt: Date.now(),
    });
    const { res } = await run(req('/api/v1/sales/orders'));
    expect(res.statusCode).toBe(403);
    expect(res.body.code).toBe('LICENSE_REVOKED');
  });

  test('suspended account → 403 LICENSE_SUSPENDED reason account_suspended + account message', async () => {
    require('../license/store').get.mockResolvedValue({
      source: 'claims',
      claims: baseClaims({
        accountSuspended: true,
        status: 'suspended',
        expiresAt: rnow + 30 * DAY,
        graceUntil: 0,
      }),
      fetchedAt: Date.now(),
    });
    const { res } = await run(req('/api/v1/sales/orders'));
    expect(res.statusCode).toBe(403);
    expect(res.body).toMatchObject({
      success: false,
      code: 'LICENSE_SUSPENDED',
      reason: 'account_suspended',
    });
    expect(res.body.message).toMatch(/account has been suspended/i);
    expect(next).not.toHaveBeenCalled();
  });

  test('no cache + MC down → 503 fail-closed', async () => {
    require('../license/store').get.mockResolvedValue(null);
    const { res } = await run(req('/api/v1/sales/orders'));
    expect(res.statusCode).toBe(503);
    expect(res.body.code).toBe('LICENSE_UNAVAILABLE');
  });

  test('health/status/metrics/preflight/logout exempt — no store call', async () => {
    const storeMock = require('../license/store');
    for (const r of [
      req('/api/v1/health'),
      req('/api/v1/license/status'),
      req('/metrics'),
      req('/api-docs'),
      req('/api/v1/auth/logout', 'POST'),
      req('/api/v1/auth/login', 'OPTIONS'),
    ]) {
      const before = storeMock.get.mock.calls.length;
      const { passed } = await run(r);
      expect(passed).toBe(true);
      expect(storeMock.get.mock.calls.length).toBe(before);
    }
  });

  test('missing plan feature → 403 LICENCE_FEATURE_NOT_ENTITLED', async () => {
    require('../license/store').get.mockResolvedValue({
      source: 'claims',
      claims: baseClaims({ features: ['erp.sales'] }),
      fetchedAt: Date.now(),
    });
    const { res } = await run(req('/api/v1/quality/inspections'));
    expect(res.statusCode).toBe(403);
    expect(res.body).toMatchObject({ code: 'LICENCE_FEATURE_NOT_ENTITLED', requiredFeature: 'erp.quality' });
    expect(next).not.toHaveBeenCalled();
  });

  test('DISABLED guard is a no-op even with a locked cache present', async () => {
    process.env.LICENSE_GUARD_ENABLED = 'false';
    delete process.env.MASTER_CONTROLLER_URLS;
    jest.resetModules();
    process.env.LICENSE_GUARD_ENABLED = 'false';
    jest.doMock('../license/store', () => ({ get: jest.fn(), refresh: jest.fn(), forceRefresh: jest.fn(), start: jest.fn(), stop: jest.fn(), peek: () => null, reset: jest.fn(), setPinnedKey: jest.fn(), fetchSigningKey: jest.fn() }));
    jest.doMock('../license/audit', () => ({ record: jest.fn(), flush: jest.fn(), stop: jest.fn() }));
    const mw = require('../license/middleware');
    const res = makeRes();
    const n = jest.fn();
    mw.licenseMiddleware(req('/api/v1/sales/orders'), res, n);
    await new Promise((r) => setImmediate(r));
    expect(n).toHaveBeenCalled();
    process.env.LICENSE_GUARD_ENABLED = 'true';
    process.env.MASTER_CONTROLLER_URLS = 'http://mc.test:8001';
  });

  test('anchor mismatch → 403 LICENSE_KEY_MISMATCH with vendor message', async () => {
    require('../license/store').get.mockResolvedValue({
      source: 'claims',
      claims: baseClaims({ expiresAt: rnow + 30 * DAY, graceUntil: rnow + 37 * DAY }),
      anchorMismatch: 'license_key_mismatch',
      fetchedAt: Date.now(),
    });
    const { res } = await run(req('/api/v1/sales/orders'));
    expect(res.statusCode).toBe(403);
    expect(res.body).toMatchObject({ success: false, code: 'LICENSE_KEY_MISMATCH' });
    expect(res.body.message).toMatch(/wrong licence/i);
    expect(next).not.toHaveBeenCalled();
  });
});

/* ==================================================== deployment anchor (J) */

describe('deployment anchor: checkAnchor', () => {
  const { ANCHOR, isConfigured, checkAnchor } = require('../license/anchor');

  test('unconfigured anchor → check off', () => {
    expect(isConfigured({ LICENSE_KEY: '' })).toBe(false);
    expect(isConfigured(ANCHOR)).toBe(false); // shipped empty (dev build)
    expect(checkAnchor({ LICENSE_KEY: '' }, baseClaims())).toBeNull();
  });

  test('matching key → null; no claims → null (status-only path unaffected)', () => {
    const anchor = { LICENSE_KEY: 'KEY-1' };
    expect(checkAnchor(anchor, baseClaims())).toBeNull();
    expect(checkAnchor(anchor, null)).toBeNull();
  });

  test('wrong key → mismatch; claims without key → missing', () => {
    const anchor = { LICENSE_KEY: 'LIC-OTHER' };
    expect(checkAnchor(anchor, baseClaims())).toBe('license_key_mismatch');
    const { licenseKey, ...noKey } = baseClaims();
    expect(checkAnchor(anchor, noKey)).toBe('claims_missing_license_key');
  });

  test('reconcileAnchorFlag recomputes stale flags on Redis load', () => {
    const { reconcileAnchorFlag } = require('../license/anchor');

    // Stale flag from a wrong-anchor window + anchor now off → cleared.
    const stale = { source: 'claims', claims: baseClaims(), anchorMismatch: 'license_key_mismatch' };
    reconcileAnchorFlag(stale, { LICENSE_KEY: '' });
    expect(stale.anchorMismatch).toBeUndefined();

    // Anchor on with the RIGHT key → stale flag cleared.
    reconcileAnchorFlag(stale, { LICENSE_KEY: 'KEY-1' });
    expect(stale.anchorMismatch).toBeUndefined();

    // Anchor on with a DIFFERENT key → flag set (fresh compute).
    const clean = { source: 'claims', claims: baseClaims() };
    reconcileAnchorFlag(clean, { LICENSE_KEY: 'LIC-ELSE' });
    expect(clean.anchorMismatch).toBe('license_key_mismatch');

    expect(reconcileAnchorFlag(null)).toBeNull();
  });
});

describe('boot self-check (Milestone J)', () => {
  const { assertBootRules } = require('../license/boot');
  const activeGuard = { active: true };

  test('R1: production requires explicit true/false LICENSE_GUARD_ENABLED', () => {
    expect(() => assertBootRules({ env: {}, nodeEnv: 'production', guard: activeGuard, anchor: { LICENSE_KEY: 'LIC-1' } })).toThrow(/explicitly/i);
    expect(() => assertBootRules({ env: { LICENSE_GUARD_ENABLED: '' }, nodeEnv: 'production', guard: activeGuard, anchor: { LICENSE_KEY: 'LIC-1' } })).toThrow(/explicitly/i);
    expect(() => assertBootRules({ env: { LICENSE_GUARD_ENABLED: 'yes' }, nodeEnv: 'production', guard: activeGuard, anchor: { LICENSE_KEY: 'LIC-1' } })).toThrow(/explicitly/i);
    expect(assertBootRules({ env: { LICENSE_GUARD_ENABLED: 'false' }, nodeEnv: 'production', guard: { active: false }, anchor: {} })).toBe(true);
    expect(assertBootRules({ env: { LICENSE_GUARD_ENABLED: 'true' }, nodeEnv: 'production', guard: activeGuard, anchor: { LICENSE_KEY: 'LIC-1' } })).toBe(true);
  });

  test('R2: production + active guard + empty anchor → throw; dev → ok', () => {
    const env = { LICENSE_GUARD_ENABLED: 'true' };
    expect(() => assertBootRules({ env, nodeEnv: 'production', guard: activeGuard, anchor: {} })).toThrow(/LICENSE_KEY/i);
    expect(assertBootRules({ env, nodeEnv: 'development', guard: activeGuard, anchor: {} })).toBe(true);
  });

  test('R3: pinned credential must equal DEVICE_CREDENTIAL_ID (any env)', () => {
    expect(() => assertBootRules({ env: { DEVICE_CREDENTIAL_ID: 'other' }, nodeEnv: 'development', guard: {}, anchor: { CREDENTIAL_ID: 'cred_a' } })).toThrow(/different deployment/i);
    expect(assertBootRules({ env: { DEVICE_CREDENTIAL_ID: 'cred_a' }, nodeEnv: 'development', guard: {}, anchor: { CREDENTIAL_ID: 'cred_a' } })).toBe(true);
    expect(() => assertBootRules({ env: {}, nodeEnv: 'development', guard: {}, anchor: { CREDENTIAL_ID: 'cred_a' } })).toThrow(/different deployment/i);
  });
});

describe('evaluate: anchor mismatch', () => {
  test('entry.anchorMismatch → LICENSE_KEY_MISMATCH before claims pass', () => {
    const v = evaluate({ source: 'claims', claims: baseClaims(), anchorMismatch: 'license_key_mismatch' }, now);
    expect(v).toMatchObject({ valid: false, code: CODES.KEY_MISMATCH });
    expect(v.reason).toMatch(/^anchor_/);
  });

  test('rejected credential beats anchor (MC lock stays authoritative)', () => {
    const v = evaluate({ rejected: true, anchorMismatch: 'license_key_mismatch' }, now);
    expect(v.code).toBe(CODES.REVOKED);
  });
});

describe('store: anchor flagging on build', () => {
  const { ANCHOR } = require('../license/anchor');

  afterEach(() => {
    ANCHOR.LICENSE_KEY = ''; // always restore the shipped empty anchor
  });

  test('mismatched claims flagged, matching claims clean, status-only untouched', () => {
    ANCHOR.LICENSE_KEY = 'LIC-RIGHT';

    const wrong = store.buildEntry({ source: 'claims', claims: baseClaims({ licenseKey: 'LIC-WRONG' }) });
    expect(wrong.anchorMismatch).toBe('license_key_mismatch');

    const right = store.buildEntry({ source: 'claims', claims: baseClaims({ licenseKey: 'LIC-RIGHT' }) });
    expect(right.anchorMismatch).toBeUndefined();

    const statusOnly = store.buildEntry({ source: 'status', subscriptionStatus: { subscription: null } });
    expect(statusOnly.anchorMismatch).toBeUndefined();
  });

  test('unconfigured anchor flags nothing (dev drill unaffected)', () => {
    const entry = store.buildEntry({ source: 'claims', claims: baseClaims() });
    expect(entry.anchorMismatch).toBeUndefined();
  });
});

/* ============================================================ renew-link handler */
const { renewLinkHandler } = require('../license/renew-link');
const { getClient } = require('../license/client');

const mockRes = () => {
  const res = { statusCode: null, body: null };
  res.status = (code) => {
    res.statusCode = code;
    return res;
  };
  res.json = (payload) => {
    res.body = payload;
    return res;
  };
  return res;
};

describe('renew-link handler (POST /api/v1/license/renew-link)', () => {
  test('passes the MC envelope through unchanged (payments ON)', async () => {
    const payload = {
      success: true,
      data: { onlinePaymentsEnabled: true, url: 'http://mc.test:8001/pay/abc', renewalId: 6 },
    };
    getClient.mockReturnValueOnce({ renewLink: jest.fn().mockResolvedValue(payload) });

    const res = mockRes();
    await renewLinkHandler({}, res);

    expect(res.statusCode).toBe(200);
    expect(res.body).toEqual(payload);
  });

  test('MC unreachable → 503 with a human message', async () => {
    const err = new Error('MC unreachable: timeout');
    err.code = 'E_MC_UNREACHABLE';
    getClient.mockReturnValueOnce({ renewLink: jest.fn().mockRejectedValue(err) });

    const res = mockRes();
    await renewLinkHandler({}, res);

    expect(res.statusCode).toBe(503);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toMatch(/unreachable/i);
  });

  test('circuit open → 503 (fail-closed, not a console URL)', async () => {
    const err = new Error('license circuit breaker open');
    err.code = 'E_CIRCUIT_OPEN';
    getClient.mockReturnValueOnce({ renewLink: jest.fn().mockRejectedValue(err) });

    const res = mockRes();
    await renewLinkHandler({}, res);

    expect(res.statusCode).toBe(503);
    expect(res.body.code).toBe('E_CIRCUIT_OPEN');
  });

  test('revoked device credential → 403', async () => {
    const err = new Error('MC rejected device credential');
    err.code = 'E_DEVICE_REJECTED';
    err.status = 401;
    getClient.mockReturnValueOnce({ renewLink: jest.fn().mockRejectedValue(err) });

    const res = mockRes();
    await renewLinkHandler({}, res);

    expect(res.statusCode).toBe(403);
    expect(res.body.code).toBe('E_DEVICE_REJECTED');
  });

  test('MC 4xx (non-renewable subscription) passes through with its message', async () => {
    const err = new Error('Request failed with status code 400');
    err.response = {
      status: 400,
      data: { success: false, error: { message: 'Perpetual subscriptions do not renew' } },
    };
    getClient.mockReturnValueOnce({ renewLink: jest.fn().mockRejectedValue(err) });

    const res = mockRes();
    await renewLinkHandler({}, res);

    expect(res.statusCode).toBe(400);
    expect(res.body.error.message).toMatch(/perpetual/i);
  });
});

/* ======================================== status wiring proof (GAP-1) =====
 * server.js mounts /api/v1/license/status AFTER app.use(licence.middleware),
 * so a status request traverses the middleware and publicView reports `enforced`
 * from that mount proof. Commenting out the app.use line must surface as
 * enforced:false (frontend → "enforcement disabled" + public-report to MC).
 */
const { licenseMiddleware, isWired, resetWired } = require('../license/middleware');
const { publicView } = require('../license/status');

describe('status wiring proof (GAP-1): enforced follows app.use', () => {
  beforeEach(() => resetWired());

  const entry = { installationId: '7', fetchedAt: Date.now(), subscriptionStatus: null };
  const verdict = {
    valid: true,
    state: 'normal',
    code: null,
    reason: null,
    inGrace: false,
    expiresAt: now + 30 * DAY,
    graceUntil: null,
    features: null,
    edition: 'pro',
    seats: 0,
    subscription: null,
  };

  test('middleware never invoked (app.use commented out) → enforced:false', () => {
    expect(isWired()).toBe(false);
    const view = publicView(entry, verdict, null);
    expect(view.enforced).toBe(false);
    expect(view.valid).toBe(true); // verdict itself is untouched — only the proof flag flips
  });

  test('one pass through the middleware → enforced:true', () => {
    const next = jest.fn();
    licenseMiddleware({ method: 'GET', path: '/api/v1/health' }, {}, next);
    expect(next).toHaveBeenCalled();
    expect(isWired()).toBe(true);
    expect(publicView(entry, verdict, null).enforced).toBe(true);
  });
});
