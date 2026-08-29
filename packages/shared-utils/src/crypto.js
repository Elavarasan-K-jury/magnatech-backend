'use strict'

/**
 * FIPS-Compliant AES-256-GCM Encryption Utility
 *
 * Uses Node.js native crypto module for AES-256-GCM encryption.
 * Each plaintext gets a unique 12-byte IV and an authentication tag.
 *
 * Encrypted format (stored in DB): base64(iv 12B + authTag 16B + ciphertext)
 *
 * NIST SP 800-171 / CMMC Compliance:
 * - AES-256-GCM (FIPS 197 + SP 800-38D)
 * - Unique 12-byte IV per encryption operation
 * - Authentication tag verification on decrypt
 * - Constant-time comparison for auth tags
 * - Zeroized plaintext references after use
 */

const crypto = require('crypto')

const ALGORITHM = 'aes-256-gcm'
const IV_LENGTH = 12   // 96 bits per NIST SP 800-38D recommendation
const AUTH_TAG_LENGTH = 16  // 128-bit auth tag
const KEY_LENGTH = 32  // 256 bits for AES-256

/**
 * Validate encryption key format and length.
 * @param {Buffer} key
 * @throws {Error} If key is invalid
 */
function validateKey(key) {
  if (!Buffer.isBuffer(key)) {
    throw new Error('[Crypto] Encryption key must be a Buffer')
  }
  if (key.length !== KEY_LENGTH) {
    throw new Error(`[Crypto] Encryption key must be ${KEY_LENGTH} bytes (256 bits), got ${key.length} bytes`)
  }
}

/**
 * Encrypt plaintext using AES-256-GCM.
 *
 * @param {string} plaintext - The data to encrypt
 * @param {Buffer} key - 256-bit encryption key
 * @param {string} [associatedData=''] - Optional AAD for additional authentication
 * @returns {string} Base64-encoded string: IV(12) + AuthTag(16) + Ciphertext
 */
function encrypt(plaintext, key, associatedData = '') {
  if (typeof plaintext !== 'string') {
    throw new Error('[Crypto] Plaintext must be a string')
  }
  if (!plaintext) {
    throw new Error('[Crypto] Plaintext cannot be empty')
  }

  validateKey(key)

  // Generate cryptographically secure random IV
  const iv = crypto.randomBytes(IV_LENGTH)

  // Create cipher with AES-256-GCM
  const cipher = crypto.createCipheriv(ALGORITHM, key, iv, {
    authTagLength: AUTH_TAG_LENGTH,
  })

  // Set associated authenticated data (AAD) if provided
  if (associatedData) {
    cipher.setAAD(Buffer.from(associatedData, 'utf8'))
  }

  // Encrypt
  let ciphertext = cipher.update(plaintext, 'utf8')
  ciphertext = Buffer.concat([ciphertext, cipher.final()])

  // Get authentication tag
  const authTag = cipher.getAuthTag()

  // Concatenate: IV + AuthTag + Ciphertext
  const encrypted = Buffer.concat([iv, authTag, ciphertext])

  // Zeroize sensitive references
  plaintext = null

  return encrypted.toString('base64')
}

/**
 * Decrypt ciphertext using AES-256-GCM.
 *
 * @param {string} encryptedBase64 - Base64-encoded IV(12) + AuthTag(16) + Ciphertext
 * @param {Buffer} key - 256-bit encryption key
 * @param {string} [associatedData=''] - Optional AAD (must match encryption AAD)
 * @returns {string} Decrypted plaintext
 * @throws {Error} If decryption fails or auth tag verification fails
 */
function decrypt(encryptedBase64, key, associatedData = '') {
  if (typeof encryptedBase64 !== 'string') {
    throw new Error('[Crypto] Encrypted data must be a base64 string')
  }
  if (!encryptedBase64) {
    throw new Error('[Crypto] Encrypted data cannot be empty')
  }

  validateKey(key)

  const encryptedBuffer = Buffer.from(encryptedBase64, 'base64')

  // Minimum size: IV(12) + AuthTag(16) + at least 1 byte ciphertext
  const minLength = IV_LENGTH + AUTH_TAG_LENGTH + 1
  if (encryptedBuffer.length < minLength) {
    throw new Error('[Crypto] Encrypted data is corrupted or too short')
  }

  // Extract components
  const iv = encryptedBuffer.subarray(0, IV_LENGTH)
  const authTag = encryptedBuffer.subarray(IV_LENGTH, IV_LENGTH + AUTH_TAG_LENGTH)
  const ciphertext = encryptedBuffer.subarray(IV_LENGTH + AUTH_TAG_LENGTH)

  // Create decipher
  const decipher = crypto.createDecipheriv(ALGORITHM, key, iv, {
    authTagLength: AUTH_TAG_LENGTH,
  })

  // Set auth tag for verification
  decipher.setAuthTag(authTag)

  // Set AAD if provided (must match encryption)
  if (associatedData) {
    decipher.setAAD(Buffer.from(associatedData, 'utf8'))
  }

  // Decrypt and verify auth tag (throws if verification fails)
  let plaintext = decipher.update(ciphertext, null, 'utf8')
  plaintext += decipher.final('utf8')

  // Zeroize sensitive references
  iv.fill(0)
  authTag.fill(0)
  ciphertext.fill(0)
  encryptedBuffer.fill(0)

  return plaintext
}

/**
 * Check if a value appears to be encrypted (base64 format with minimum length).
 * Used to avoid double-encrypting already-encrypted values.
 *
 * @param {string} value
 * @returns {boolean}
 */
function isEncrypted(value) {
  if (typeof value !== 'string' || !value) return false

  try {
    const buf = Buffer.from(value, 'base64')
    // Must be valid base64 and at minimum length: IV(12) + Tag(16) + 1 byte = 29 bytes
    // base64 encoding of 29 bytes = 40 chars
    return buf.length >= IV_LENGTH + AUTH_TAG_LENGTH + 1 && buf.toString('base64') === value
  } catch {
    return false
  }
}

module.exports = {
  encrypt,
  decrypt,
  isEncrypted,
  KEY_LENGTH,
  IV_LENGTH,
  AUTH_TAG_LENGTH,
  ALGORITHM,
}
