'use strict';

/**
 * Prometheus metrics for the licence guard (licence.md §7c).
 * Always registered (cheap); exposure is gated by LICENSE_METRICS_ENABLED.
 *
 *   license_state{state="normal|grace|locked|unknown"}   gauge 0/1
 *   license_seconds_to_expiry                             gauge
 *   license_refresh_total{result="success|failure|rejected"} counter
 *   license_block_total{code="LICENSE_*|LICENCE_*"}       counter
 *   license_feature_block_total                           counter
 *   license_seat_block_total                              counter
 *   mc_up                                                 gauge 0/1
 *   mc_breaker_open                                       gauge 0/1
 */

const { Registry, Gauge, Counter } = require('prom-client');

const registry = new Registry();

const licenseState = new Gauge({
  name: 'license_state',
  help: 'Current licence state (1 = active state)',
  labelNames: ['state'],
  registers: [registry],
});

const secondsToExpiry = new Gauge({
  name: 'license_seconds_to_expiry',
  help: 'Seconds until licence expiry (negative = past expiry)',
  registers: [registry],
});

const refreshTotal = new Counter({
  name: 'license_refresh_total',
  help: 'MC verdict refresh attempts',
  labelNames: ['result'],
  registers: [registry],
});

const blockTotal = new Counter({
  name: 'license_block_total',
  help: 'Requests blocked by the licence guard',
  labelNames: ['code'],
  registers: [registry],
});

const featureBlockTotal = new Counter({
  name: 'license_feature_block_total',
  help: 'Requests blocked for missing plan feature',
  registers: [registry],
});

const seatBlockTotal = new Counter({
  name: 'license_seat_block_total',
  help: 'Requests blocked by seat limit',
  registers: [registry],
});

const mcUp = new Gauge({ name: 'mc_up', help: 'Master Controller reachable (1 = up)', registers: [registry] });
const breakerOpen = new Gauge({ name: 'mc_breaker_open', help: 'MC circuit breaker open (1 = open)', registers: [registry] });

const STATES = ['normal', 'grace', 'locked', 'unknown'];

const setState = (state) => {
  STATES.forEach((s) => licenseState.set({ state: s }, s === state ? 1 : 0));
};

const recordVerdict = (verdict) => {
  if (!verdict) {
    setState('unknown');
    return;
  }
  setState(verdict.state || 'unknown');
  if (verdict.expiresAt) {
    secondsToExpiry.set(verdict.expiresAt - Math.floor(Date.now() / 1000));
  }
};

const recordRefresh = (result) => refreshTotal.inc({ result });

const recordBlock = (code) => blockTotal.inc({ code: String(code || 'UNKNOWN') });

module.exports = {
  registry,
  setState,
  recordVerdict,
  recordRefresh,
  recordBlock,
  featureBlock: () => featureBlockTotal.inc(),
  seatBlock: () => seatBlockTotal.inc(),
  setMcUp: (up) => mcUp.set(up ? 1 : 0),
  setBreakerOpen: (open) => breakerOpen.set(open ? 1 : 0),
  /** Raw Prometheus text for the /metrics handler. */
  render: () => registry.metrics(),
  contentType: () => registry.contentType,
};
