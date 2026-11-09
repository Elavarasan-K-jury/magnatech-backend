'use strict'

const crypto = require('crypto')
const { getRedisClient, AppError } = require('@aerospace/shared-utils')

const TOKEN_TTL_SECONDS = 10 * 60
const GETDEL_LUA = `
local value = redis.call('GET', KEYS[1])
if value then redis.call('DEL', KEYS[1]) end
return value
`

function tokenKey(token) {
  return `pwdchange:${crypto.createHash('sha256').update(String(token)).digest('hex')}`
}

async function createPasswordChangeToken(user) {
  const token = crypto.randomBytes(32).toString('base64url')
  const payload = JSON.stringify({
    userId: user.id,
    passwordHash: user.passwordHash,
  })
  try {
    await getRedisClient().set(tokenKey(token), payload, 'EX', TOKEN_TTL_SECONDS)
  } catch (err) {
    console.error(`[auth] Password-change token write failed: ${err.name}`)
    throw new AppError(503, 'Authentication temporarily unavailable')
  }
  return { token, expiresIn: TOKEN_TTL_SECONDS }
}

async function consumePasswordChangeToken(token) {
  if (!token) return null
  let raw
  try {
    raw = await getRedisClient().eval(GETDEL_LUA, 1, tokenKey(token))
  } catch (err) {
    console.error(`[auth] Password-change token read failed: ${err.name}`)
    throw new AppError(503, 'Authentication temporarily unavailable')
  }
  if (!raw) return null
  try {
    const data = JSON.parse(raw)
    if (!data.userId || !data.passwordHash) return null
    return data
  } catch {
    return null
  }
}

module.exports = { createPasswordChangeToken, consumePasswordChangeToken }
