'use strict'

const crypto = require('crypto')
const { getRedisClient, AppError } = require('@aerospace/shared-utils')

const LOGIN_WINDOW_SECONDS = intEnv('AUTH_LOGIN_WINDOW_SECONDS', 900)
const LOGIN_THRESHOLD = intEnv('AUTH_LOGIN_FAILURE_THRESHOLD', 5)
const LOGIN_BASE_LOCK_SECONDS = intEnv('AUTH_LOGIN_LOCK_BASE_SECONDS', 30)
const LOGIN_MAX_LOCK_SECONDS = intEnv('AUTH_LOGIN_LOCK_MAX_SECONDS', 900)

const OTP_SEND_WINDOW_SECONDS = intEnv('AUTH_OTP_SEND_WINDOW_SECONDS', 900)
const OTP_SEND_LIMIT = intEnv('AUTH_OTP_SEND_LIMIT', 3)
const OTP_VERIFY_WINDOW_SECONDS = intEnv('AUTH_OTP_VERIFY_WINDOW_SECONDS', 900)
const OTP_VERIFY_THRESHOLD = intEnv('AUTH_OTP_VERIFY_THRESHOLD', 5)
const OTP_VERIFY_BASE_LOCK_SECONDS = intEnv('AUTH_OTP_VERIFY_LOCK_BASE_SECONDS', 30)
const OTP_VERIFY_MAX_LOCK_SECONDS = intEnv('AUTH_OTP_VERIFY_LOCK_MAX_SECONDS', 900)

const RECORD_FAILURE_LUA = `
local count = redis.call('INCR', KEYS[1])
if count == 1 then redis.call('EXPIRE', KEYS[1], ARGV[1]) end
local threshold = tonumber(ARGV[2])
if count >= threshold then
  local exponent = count - threshold
  local lockSeconds = tonumber(ARGV[3]) * (2 ^ exponent)
  local maxLock = tonumber(ARGV[4])
  if lockSeconds > maxLock then lockSeconds = maxLock end
  redis.call('SET', KEYS[2], '1', 'EX', lockSeconds)
end
return count
`

function intEnv(name, fallback) {
  const value = parseInt(process.env[name], 10)
  return Number.isFinite(value) && value > 0 ? value : fallback
}

function accountKey(scope, email) {
  const normalized = String(email || '').trim().toLowerCase()
  const digest = crypto.createHash('sha256').update(normalized).digest('hex')
  return `auth:throttle:${scope}:${digest}`
}

function tooManyAttempts(message, retryAfterSeconds) {
  const error = new AppError(429, message)
  error.retryAfterSeconds = retryAfterSeconds
  return error
}

async function retryAfter(client, key) {
  try {
    const ttl = await client.ttl(key)
    return ttl > 0 ? ttl : 1
  } catch {
    return 1
  }
}

async function assertNotLocked(client, lockKey, message) {
  try {
    const ttl = await client.ttl(lockKey)
    if (ttl > 0) throw tooManyAttempts(message, ttl)
  } catch (err) {
    if (err instanceof AppError) throw err
    console.error(`[auth] Account throttle read failed: ${err.name}`)
  }
}

async function recordFailure(client, countKey, lockKey, windowSeconds, threshold, baseLockSeconds, maxLockSeconds) {
  try {
    await client.eval(
      RECORD_FAILURE_LUA,
      2,
      countKey,
      lockKey,
      windowSeconds,
      threshold,
      baseLockSeconds,
      maxLockSeconds
    )
  } catch (err) {
    console.error(`[auth] Account throttle write failed: ${err.name}`)
  }
}

async function clear(client, ...keys) {
  try {
    await client.del(...keys)
  } catch (err) {
    console.error(`[auth] Account throttle clear failed: ${err.name}`)
  }
}

async function checkLoginAllowed(email) {
  const client = getRedisClient()
  const lockKey = accountKey('login-lock', email)
  await assertNotLocked(
    client,
    lockKey,
    'Too many login attempts. Please try again later.'
  )
}

async function recordLoginFailure(email) {
  const client = getRedisClient()
  await recordFailure(
    client,
    accountKey('login-fail', email),
    accountKey('login-lock', email),
    LOGIN_WINDOW_SECONDS,
    LOGIN_THRESHOLD,
    LOGIN_BASE_LOCK_SECONDS,
    LOGIN_MAX_LOCK_SECONDS
  )
}

async function clearLoginFailures(email) {
  await clear(getRedisClient(), accountKey('login-fail', email), accountKey('login-lock', email))
}

async function consumeOtpSend(email) {
  const client = getRedisClient()
  const key = accountKey('otp-send', email)
  try {
    const count = await client.incr(key)
    if (count === 1) await client.expire(key, OTP_SEND_WINDOW_SECONDS)
    if (count > OTP_SEND_LIMIT) {
      throw tooManyAttempts('Too many OTP requests. Please try again later.', await retryAfter(client, key))
    }
  } catch (err) {
    if (err instanceof AppError) throw err
    console.error(`[auth] OTP send throttle failed: ${err.name}`)
  }
}

async function checkOtpVerifyAllowed(email) {
  const client = getRedisClient()
  const lockKey = accountKey('otp-verify-lock', email)
  await assertNotLocked(
    client,
    lockKey,
    'Too many invalid OTP attempts. Please try again later.'
  )
}

async function recordOtpVerifyFailure(email) {
  const client = getRedisClient()
  await recordFailure(
    client,
    accountKey('otp-verify-fail', email),
    accountKey('otp-verify-lock', email),
    OTP_VERIFY_WINDOW_SECONDS,
    OTP_VERIFY_THRESHOLD,
    OTP_VERIFY_BASE_LOCK_SECONDS,
    OTP_VERIFY_MAX_LOCK_SECONDS
  )
}

async function clearOtpVerifyFailures(email) {
  await clear(getRedisClient(), accountKey('otp-verify-fail', email), accountKey('otp-verify-lock', email))
}

module.exports = {
  checkLoginAllowed,
  recordLoginFailure,
  clearLoginFailures,
  consumeOtpSend,
  checkOtpVerifyAllowed,
  recordOtpVerifyFailure,
  clearOtpVerifyFailures,
}
