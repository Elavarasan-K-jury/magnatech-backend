'use strict';

/**
 * Licence guard — public entry point (licence.md).
 *
 *   const licence = require('./license').init()
 *   app.get('/api/v1/license/status', licence.statusHandler)
 *   app.use(licence.middleware)
 *
 * `init()` with LICENSE_GUARD_ENABLED off/unconfigured returns no-op
 * handlers — the disabled mode is byte-identical to a plain proxy (§12).
 */

const { config } = require('../config');
const { licenseMiddleware } = require('./middleware');
const { statusHandler } = require('./status');
const { renewLinkHandler } = require('./renew-link');
const store = require('./store');
const audit = require('./audit');
const metrics = require('./metrics');
const { ANCHOR } = require('./anchor');
const { assertBootRules } = require('./boot');

const NOOP_STATUS = (req, res) =>
  res.status(200).json({
    success: true,
    data: { enforced: false, valid: true, state: 'disabled', code: null, portalUrl: null },
  });

const init = () => {
  const guard = config.licenseGuard;

  // Boot self-check (Milestone J): must run BEFORE the disabled-return so a
  // production box can never come up silently unguarded or wrongly anchored.
  // Throws on violation — the process refuses to start.
  assertBootRules({ env: process.env, nodeEnv: process.env.NODE_ENV || 'development', guard, anchor: ANCHOR });

  if (!guard.active) {
    console.warn(
      '[license] guard DISABLED (%s)',
      !guard.enabled
        ? 'LICENSE_GUARD_ENABLED != true'
        : 'MASTER_CONTROLLER_URLS / DEVICE_CREDENTIAL_* incomplete'
    );
    return {
      active: false,
      middleware: (req, res, next) => next(),
      statusHandler: NOOP_STATUS,
      renewLinkHandler,
      metricsHandler: (req, res) => res.status(404).end(),
      shutdown: () => undefined,
    };
  }

  store.start();
  console.log(
    '[license] guard ACTIVE → MC %s (refresh %sms, tls %s, audit %s, seats %s, metrics %s)',
    guard.urls.join(','),
    guard.refreshIntervalMs,
    guard.strictTls ? 'pinned' : 'standard',
    guard.auditEnabled ? 'on' : 'off',
    guard.seatEnforce ? 'on' : 'off',
    guard.metricsEnabled ? 'on' : 'off'
  );

  return {
    active: true,
    middleware: licenseMiddleware,
    statusHandler,
    renewLinkHandler,
    metricsHandler: guard.metricsEnabled
      ? (req, res) => {
          res.set('Content-Type', metrics.contentType());
          metrics.render().then((body) => res.status(200).send(body)).catch(() => res.status(500).end());
        }
      : (req, res) => res.status(404).end(),
    shutdown: () => {
      store.stop();
      audit.stop();
    },
  };
};

module.exports = { init };
