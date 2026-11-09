'use strict'

const crypto = require('crypto')

const UPPER = 'ABCDEFGHJKLMNPQRSTUVWXYZ'
const LOWER = 'abcdefghijkmnopqrstuvwxyz'
const DIGITS = '23456789'
const SYMBOLS = '!@#$%^&*'
const ALL = UPPER + LOWER + DIGITS + SYMBOLS

function pick(charset) {
  return charset[crypto.randomInt(0, charset.length)]
}

function shuffle(chars) {
  for (let i = chars.length - 1; i > 0; i -= 1) {
    const j = crypto.randomInt(0, i + 1)
    ;[chars[i], chars[j]] = [chars[j], chars[i]]
  }
  return chars
}

/**
 * Cryptographically random temporary password. Contains at least one upper,
 * lower, digit and symbol character, and never uses ambiguous 0/O/1/l/I.
 */
function generateTemporaryPassword(length = 20) {
  const size = Math.max(12, length)
  const chars = [pick(UPPER), pick(LOWER), pick(DIGITS), pick(SYMBOLS)]
  while (chars.length < size) chars.push(pick(ALL))
  return shuffle(chars).join('')
}

module.exports = { generateTemporaryPassword }
