const jwt = require('jsonwebtoken')

const DEFAULT_SECRET = 'dev-secret-change-in-production'

function signToken(payload, secret, expiresIn) {
  return jwt.sign(payload, secret || DEFAULT_SECRET, { expiresIn: expiresIn || '7d' })
}

function verifyToken(token, secret) {
  return jwt.verify(token, secret || DEFAULT_SECRET)
}

module.exports = { signToken, verifyToken }
