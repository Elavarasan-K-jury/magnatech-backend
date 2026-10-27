'use strict';

/**
 * Block-event audit shipping (licence.md §7a).
 * Batches licence block events and POSTs them to MC /api/device/audit
 * (device-authenticated) so denials land in the controller's audit trail —
 * on infra the customer cannot edit. Fire-and-forget: a failed ship is
 * logged locally, never blocks the request.
 */

const { config } = require('../config');
const { getClient } = require('./client');

const FLUSH_INTERVAL_MS = 5000;
const MAX_BATCH = 25;
const DEDUP_WINDOW_MS = 60_000; // same code+path at most once/min (log flood guard)

let batch = [];
let timer = null;
const lastSent = new Map(); // `${code}:${method}:${path}` -> ts

const flush = async () => {
  if (batch.length === 0) return;
  const events = batch;
  batch = [];
  if (!config.licenseGuard.auditEnabled) return;
  try {
    await getClient().postAudit({ events });
  } catch (err) {
    // Never fatal — local structured log keeps the trail anyway.
    console.warn('[license] audit ship failed (%s): %s', events.length, err.message);
  }
};

const record = (event) => {
  const key = `${event.code || 'UNKNOWN'}:${event.method || ''}:${event.path || ''}`;
  const now = Date.now();
  const last = lastSent.get(key) || 0;
  if (now - last < DEDUP_WINDOW_MS) return; // suppressed duplicate block
  lastSent.set(key, now);
  if (lastSent.size > 500) {
    for (const [k, t] of lastSent) if (now - t > DEDUP_WINDOW_MS) lastSent.delete(k);
  }

  const entry = { at: new Date().toISOString(), ...event };
  // Local structured trail (always on — greppable in gateway logs).
  console.log('[license-block] %s', JSON.stringify(entry));
  batch.push(entry);
  if (batch.length >= MAX_BATCH) {
    flush().catch(() => undefined);
    return;
  }
  if (!timer) {
    timer = setTimeout(() => {
      timer = null;
      flush().catch(() => undefined);
    }, FLUSH_INTERVAL_MS);
    if (timer.unref) timer.unref();
  }
};

const stop = () => {
  if (timer) clearTimeout(timer);
  timer = null;
  flush().catch(() => undefined);
};

module.exports = { record, flush, stop };
