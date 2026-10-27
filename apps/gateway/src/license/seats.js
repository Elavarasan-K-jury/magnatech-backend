'use strict';

/**
 * Seat (concurrent-user) enforcement — licence.md §7d.
 *
 * A Redis sorted set per deployment: member = sha256(user id), score = unix
 * expiry. Every authenticated request slides the member's expiry; expired
 * members are pruned before counting. When a NEW user arrives and the count
 * is already at the licensed `seats` limit → LICENCE_SEAT_LIMIT.
 *
 * Redis unavailable → in-memory fallback (per-node view; enforcement stays
 * on, just without cross-instance sharing).
 */

const crypto = require('crypto');
const { verifyToken } = require('@aerospace/shared-utils');
const { config } = require('../config');

const REDIS_KEY = 'aerospace:license:seats:v1';
const IO_TIMEOUT_MS = 600;

let memoryMap = null; // member -> expiryEpochSec (fallback)

const withTimeout = (promise, ms) =>
  Promise.race([promise, new Promise((_, reject) => setTimeout(() => reject(new Error('redis timeout')), ms))]);

const redisClient = () => require('@aerospace/shared-utils').getRedisClient(config.licenseGuard.redisUrl);

const memberOf = (sub) => crypto.createHash('sha256').update(String(sub)).digest('hex').slice(0, 32);

/** Extract the user id from a Bearer token (signature verified). */
const userFromRequest = (req) => {
  const header = req.headers && req.headers.authorization;
  if (!header || !/^Bearer\s+/i.test(header)) return null;
  const token = header.replace(/^Bearer\s+/i, '').trim();
  try {
    const payload = verifyToken(token, config.jwt.secret);
    if (!payload || payload.sub === undefined || payload.sub === null) return null;
    const expSec = payload.exp || Math.floor(Date.now() / 1000) + 900;
    return { sub: String(payload.sub), expSec };
  } catch (_) {
    return null; // invalid/expired token — auth-service will 401 it anyway
  }
};

const prune = (now) => {
  // memory fallback prune
  if (memoryMap) {
    for (const [member, exp] of memoryMap) {
      if (exp <= now) memoryMap.delete(member);
    }
  }
};

const redisPruneAndCount = async (now) => {
  try {
    const client = redisClient();
    await withTimeout(client.zremrangebyscore(REDIS_KEY, 0, now), IO_TIMEOUT_MS);
    const count = await withTimeout(client.zcard(REDIS_KEY), IO_TIMEOUT_MS);
    return { count, exists: null };
  } catch (_) {
    return null;
  }
};

/**
 * @returns {Promise<{ok:boolean, count:number, limit:number|null, reason:string|null}>}
 * `limit:null` → no license seat info → enforcement skipped upstream.
 */
const checkAndTouch = async (req, limit) => {
  const user = userFromRequest(req);
  const now = Math.floor(Date.now() / 1000);
  const ttlSec = 900; // sliding window minimum; actual exp used when present

  if (!user) return { ok: true, count: 0, limit, reason: null, tracked: false };

  const member = memberOf(user.sub);
  const expiry = Math.max(user.expSec, now + ttlSec);

  // --- Redis path
  try {
    const client = redisClient();
    const existing = await withTimeout(client.zscore(REDIS_KEY, member), IO_TIMEOUT_MS);
    const stats = await redisPruneAndCount(now);
    const count = stats ? stats.count : 0;

    if (existing !== null && existing !== undefined) {
      await withTimeout(client.zadd(REDIS_KEY, expiry, member), IO_TIMEOUT_MS);
      return { ok: true, count, limit, reason: null, tracked: true };
    }

    if (limit && count >= limit) {
      return { ok: false, count, limit, reason: 'seat_limit', tracked: true };
    }
    await withTimeout(client.zadd(REDIS_KEY, expiry, member), IO_TIMEOUT_MS);
    return { ok: true, count: count + 1, limit, reason: null, tracked: true };
  } catch (_) {
    /* fall through to memory */
  }

  // --- memory fallback
  if (!memoryMap) memoryMap = new Map();
  prune(now);
  if (memoryMap.has(member)) {
    memoryMap.set(member, expiry);
    return { ok: true, count: memoryMap.size, limit, reason: null, tracked: true };
  }
  if (limit && memoryMap.size >= limit) {
    return { ok: false, count: memoryMap.size, limit, reason: 'seat_limit', tracked: true };
  }
  memoryMap.set(member, expiry);
  return { ok: true, count: memoryMap.size, limit, reason: null, tracked: true };
};

/** Called on logout — free the seat immediately. */
const release = async (req) => {
  const user = userFromRequest(req);
  if (!user) return;
  const member = memberOf(user.sub);
  try {
    await withTimeout(redisClient().zrem(REDIS_KEY, member), IO_TIMEOUT_MS);
  } catch (_) {
    /* ignore */
  }
  if (memoryMap) memoryMap.delete(member);
};

/** Current active-seat count (status page / usage reporting). */
const countNow = async () => {
  const now = Math.floor(Date.now() / 1000);
  try {
    const client = redisClient();
    await withTimeout(client.zremrangebyscore(REDIS_KEY, 0, now), IO_TIMEOUT_MS);
    return await withTimeout(client.zcard(REDIS_KEY), IO_TIMEOUT_MS);
  } catch (_) {
    if (!memoryMap) return 0;
    prune(now);
    return memoryMap.size;
  }
};

const reset = () => {
  memoryMap = null;
};

module.exports = { checkAndTouch, release, countNow, userFromRequest, reset, REDIS_KEY };
