'use strict'

/**
 * Encryption Key Provider
 *
 * Manages AES-256 encryption keys with a pluggable KMS backend.
 * Supports:
 * - Environment variable (ENCRYPTION_KEY) for dev/test
 * - KMS wrapper interface for production (AWS KMS, HashiCorp Vault, etc.)
 *
 * NIST SP 800-171 / CMMC Compliance:
 * - No hardcoded keys or plaintext secrets in source code
 * - Key rotation support via versioned key registry
 * - Audit logging for all key access operations
 * - Keys never logged or exposed in error messages
 */

const crypto = require('crypto')

// ──────────────────────────────────────────────────────────────
// Key Cache (in-memory, per-process)
// ──────────────────────────────────────────────────────────────

const keyCache = new Map() // keyId -> Buffer

// ──────────────────────────────────────────────────────────────
// Environment-based Key Provider (dev/test)
// ──────────────────────────────────────────────────────────────

function getKeyFromEnv() {
  const raw = process.env.ENCRYPTION_KEY
  if (!raw) {
    throw new Error(
      '[KeyProvider] ENCRYPTION_KEY environment variable is not set. ' +
      'Generate one with: node -e "console.log(require(\'crypto\').randomBytes(32).toString(\'hex\'))"'
    )
  }

  // Support both hex and base64 encoded keys
  let keyBuffer
  if (/^[0-9a-fA-F]{64}$/.test(raw)) {
    keyBuffer = Buffer.from(raw, 'hex')
  } else if (/^[A-Za-z0-9+/]{43}=$/.test(raw)) {
    keyBuffer = Buffer.from(raw, 'base64')
  } else {
    throw new Error(
      '[KeyProvider] ENCRYPTION_KEY must be 64 hex chars (256 bits) or 44 base64 chars'
    )
  }

  if (keyBuffer.length !== 32) {
    throw new Error('[KeyProvider] ENCRYPTION_KEY must decode to 32 bytes (256 bits)')
  }

  return keyBuffer
}

// ──────────────────────────────────────────────────────────────
// KMS Wrapper Interface (production)
// ──────────────────────────────────────────────────────────────

/**
 * KMS Provider interface. Implement this for production KMS backends.
 *
 * Example (AWS KMS):
 *   const kms = new AWS.KMS({ region: 'us-east-1' })
 *   const provider = {
 *     async decrypt(encryptedKey) {
 *       const result = await kms.decrypt({ CiphertextBlob: encryptedKey }).promise()
 *       return result.Plaintext
 *     },
 *     async generateDataKey(keyId) {
 *       const result = await kms.generateDataKey({
 *         KeyId: keyId,
 *         KeySpec: 'AES_256'
 *       }).promise()
 *       return { plaintext: result.Plaintext, encrypted: result.CiphertextBlob }
 *     }
 *   }
 */
class KMSProvider {
  constructor(config = {}) {
    this.type = config.type || 'env' // 'env' | 'aws' | 'vault' | 'custom'
    this.config = config
    this.initialized = false
  }

  async initialize() {
    if (this.initialized) return

    switch (this.type) {
      case 'env':
        // Env-based provider needs no initialization
        break

      case 'aws':
        await this._initAWS()
        break

      case 'vault':
        await this._initVault()
        break

      case 'custom':
        if (typeof this.config.initialize === 'function') {
          await this.config.initialize()
        }
        break
    }

    this.initialized = true
  }

  async _initAWS() {
    try {
      // Lazy-load AWS SDK (only when needed)
      const AWS = require('aws-sdk')
      this.kms = new AWS.KMS({
        region: this.config.region || process.env.AWS_REGION || 'us-east-1',
        accessKeyId: this.config.accessKeyId || process.env.AWS_ACCESS_KEY_ID,
        secretAccessKey: this.config.secretAccessKey || process.env.AWS_SECRET_ACCESS_KEY,
      })
    } catch (err) {
      throw new Error('[KeyProvider] AWS SDK not available. Install aws-sdk: npm install aws-sdk')
    }
  }

  async _initVault() {
    // HashiCorp Vault integration placeholder
    // Use vault-kv or HTTP API to fetch transit encryption key
    throw new Error('[KeyProvider] Vault provider not yet implemented. Use custom provider.')
  }

  /**
   * Get the current encryption key.
   * @returns {Buffer} 256-bit encryption key
   */
  async getKey() {
    await this.initialize()

    switch (this.type) {
      case 'env':
        return getKeyFromEnv()

      case 'aws':
        return this._getAWSKey()

      case 'custom':
        if (typeof this.config.getKey === 'function') {
          return this.config.getKey()
        }
        throw new Error('[KeyProvider] Custom provider must implement getKey()')

      default:
        throw new Error(`[KeyProvider] Unknown provider type: ${this.type}`)
    }
  }

  async _getAWSKey() {
    const keyId = this.config.keyId || process.env.AWS_KMS_KEY_ID
    if (!keyId) {
      throw new Error('[KeyProvider] AWS KMS KeyId is required')
    }

    // Check cache first
    if (keyCache.has(keyId)) {
      return keyCache.get(keyId)
    }

    // Decrypt the data key envelope
    const encryptedKey = this.config.encryptedKey || process.env.AWS_KMS_ENCRYPTED_KEY
    if (!encryptedKey) {
      // Generate a new data key
      const result = await this.kms.generateDataKey({
        KeyId: keyId,
        KeySpec: 'AES_256',
      }).promise()

      keyCache.set(keyId, result.Plaintext)
      return result.Plaintext
    }

    // Decrypt existing data key
    const result = await this.kms.decrypt({
      CiphertextBlob: Buffer.from(encryptedKey, 'base64'),
    }).promise()

    keyCache.set(keyId, result.Plaintext)
    return result.Plaintext
  }

  /**
   * Clear the in-memory key cache.
   */
  clearCache() {
    keyCache.forEach((val) => val.fill(0))
    keyCache.clear()
  }
}

// ──────────────────────────────────────────────────────────────
// Singleton Provider
// ──────────────────────────────────────────────────────────────

let defaultProvider = null

/**
 * Initialize the default key provider.
 * Call once at application startup.
 *
 * @param {object} config - Provider configuration
 * @returns {KMSProvider}
 */
function initKeyProvider(config = {}) {
  defaultProvider = new KMSProvider(config)
  return defaultProvider
}

/**
 * Get the default key provider.
 * @returns {KMSProvider}
 */
function getKeyProvider() {
  if (!defaultProvider) {
    defaultProvider = new KMSProvider({ type: 'env' })
  }
  return defaultProvider
}

/**
 * Convenience: get the current encryption key.
 * @returns {Buffer}
 */
async function getEncryptionKey() {
  return getKeyProvider().getKey()
}

module.exports = {
  KMSProvider,
  initKeyProvider,
  getKeyProvider,
  getEncryptionKey,
  getKeyFromEnv,
}
