const crypto = require('crypto')
const argon2 = require('argon2')
const bcrypt = require('bcrypt')

const PASSWORD_HASH_CONFIG = Object.freeze({
  algorithm: 'argon2id',
  version: 19,
  memoryCost: 19456,
  timeCost: 2,
  parallelism: 1,
  saltLength: 16,
  hashLength: 32,
})

const ARGON2_OPTIONS = Object.freeze({
  type: argon2.argon2id,
  version: PASSWORD_HASH_CONFIG.version,
  memoryCost: PASSWORD_HASH_CONFIG.memoryCost,
  timeCost: PASSWORD_HASH_CONFIG.timeCost,
  parallelism: PASSWORD_HASH_CONFIG.parallelism,
  hashLength: PASSWORD_HASH_CONFIG.hashLength,
})

const ARGON2_REHASH_OPTIONS = Object.freeze({
  version: PASSWORD_HASH_CONFIG.version,
  memoryCost: PASSWORD_HASH_CONFIG.memoryCost,
  timeCost: PASSWORD_HASH_CONFIG.timeCost,
  parallelism: PASSWORD_HASH_CONFIG.parallelism,
})

const BCRYPT_HASH_PATTERN = /^\$2[aby]\$\d{2}\$[./A-Za-z0-9]{53}$/
const ARGON2_HASH_PATTERN = /^\$argon2(?:id|i|d)\$v=\d+\$m=\d+,t=\d+,p=\d+\$[A-Za-z0-9+/]+\$[A-Za-z0-9+/]+$/

function assertPasswordString(password) {
  if (typeof password !== 'string' || password.length === 0) {
    throw new TypeError('password must be a non-empty string')
  }
}

function isBcryptHash(hash) {
  return typeof hash === 'string' && BCRYPT_HASH_PATTERN.test(hash)
}

function isArgon2Hash(hash) {
  return typeof hash === 'string' && ARGON2_HASH_PATTERN.test(hash)
}

function isArgon2idHash(hash) {
  return isArgon2Hash(hash) && hash.startsWith('$argon2id$')
}

function argon2DigestLength(hash) {
  const digest = hash.split('$').pop()
  return Buffer.from(digest, 'base64').length
}

async function hashPassword(password) {
  assertPasswordString(password)
  const salt = crypto.randomBytes(PASSWORD_HASH_CONFIG.saltLength)
  return argon2.hash(password, { ...ARGON2_OPTIONS, salt })
}

async function verifyPassword(password, hash) {
  if (typeof password !== 'string' || typeof hash !== 'string' || hash.length === 0) {
    return false
  }

  try {
    if (hash.startsWith('$argon2')) {
      if (!isArgon2Hash(hash)) return false
      return await argon2.verify(hash, password)
    }

    if (isBcryptHash(hash)) {
      const comparableHash = hash.startsWith('$2y$') ? `$2b$${hash.slice(4)}` : hash
      return await bcrypt.compare(password, comparableHash)
    }

    return false
  } catch {
    return false
  }
}

function needsPasswordRehash(hash) {
  if (typeof hash !== 'string' || hash.length === 0) return false

  if (isBcryptHash(hash)) return true
  if (!isArgon2Hash(hash)) return false
  if (!isArgon2idHash(hash)) return true
  if (argon2DigestLength(hash) < PASSWORD_HASH_CONFIG.hashLength) return true

  try {
    return argon2.needsRehash(hash, ARGON2_REHASH_OPTIONS)
  } catch {
    return false
  }
}

module.exports = {
  PASSWORD_HASH_CONFIG,
  hashPassword,
  verifyPassword,
  needsPasswordRehash,
  isBcryptHash,
  isArgon2Hash,
  isArgon2idHash,
}
