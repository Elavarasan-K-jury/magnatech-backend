const jwt = require('jsonwebtoken')

const DEFAULT_SECRET = 'dev-secret-change-in-production'
const FALLBACK_SECRETS = new Set([DEFAULT_SECRET, 'dev-secret', 'dev-secret-key', 'secret'])

function resolveSecret(secret) {
  if (secret && !FALLBACK_SECRETS.has(secret)) return secret
  if (process.env.NODE_ENV === 'production') {
    throw new Error(
      '[jwt] Refusing to sign/verify tokens with a development fallback secret in production. ' +
      'Set JWT_SECRET to a strong, unique value.'
    )
  }
  return secret || DEFAULT_SECRET
}

function signToken(payload, secret, expiresIn) {
  return jwt.sign(payload, resolveSecret(secret), { expiresIn: expiresIn || '7d' })
}

function verifyToken(token, secret) {
  return jwt.verify(token, resolveSecret(secret))
}

module.exports = { signToken, verifyToken }
