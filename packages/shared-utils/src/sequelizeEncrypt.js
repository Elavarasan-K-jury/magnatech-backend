'use strict'

/**
 * Sequelize Encryption Hooks & Model Mixin
 *
 * Provides transparent AES-256-GCM encryption for Sequelize models.
 * Encrypts specified fields before database insertion/update,
 * decrypts them after retrieval.
 *
 * Usage:
 *   const { encryptFields } = require('@aerospace/shared-utils')
 *
 *   const User = sequelize.define('User', { ... })
 *   encryptFields(User, ['email', 'firstName', 'lastName'])
 *
 * The mixin adds these static methods:
 *   User.encryptRecord(instance)   - encrypt fields on an instance
 *   User.decryptRecord(instance)   - decrypt fields on an instance
 *   User.decryptRecords(instances) - batch decrypt
 */

const { encrypt, decrypt, isEncrypted } = require('./crypto')
const { getEncryptionKey } = require('./keyProvider')
const { auditEncrypt, auditDecrypt, auditDecryptFailure, auditError } = require('./cryptoAudit')

// ──────────────────────────────────────────────────────────────
// Internal: lazy-loaded key (cached per process)
// ──────────────────────────────────────────────────────────────

let cachedKey = null
let keyLoadPromise = null

async function getCachedKey() {
  if (cachedKey) return cachedKey

  if (!keyLoadPromise) {
    keyLoadPromise = getEncryptionKey().then(key => {
      cachedKey = key
      return key
    })
  }

  return keyLoadPromise
}

/**
 * Force reload the encryption key (for key rotation).
 */
async function reloadEncryptionKey() {
  cachedKey = null
  keyLoadPromise = null
  return getCachedKey()
}

// ──────────────────────────────────────────────────────────────
// Core: encrypt a single record's fields
// ──────────────────────────────────────────────────────────────

async function encryptRecordFields(instance, encryptedFields, modelName) {
  const key = await getCachedKey()

  for (const fieldName of encryptedFields) {
    const value = instance.getDataValue(fieldName)

    // Skip null/undefined/empty
    if (value === null || value === undefined || value === '') continue

    // Skip if already encrypted (avoid double-encryption)
    if (isEncrypted(String(value))) continue

    // Convert non-string values
    const plaintext = typeof value === 'string' ? value : String(value)

    try {
      const encrypted = encrypt(plaintext, key)
      instance.setDataValue(fieldName, encrypted)
      auditEncrypt(modelName, fieldName, instance.getDataValue('id') || 'unknown')
    } catch (err) {
      auditError('encrypt_field', err, {
        model: modelName,
        field: fieldName,
      })
      throw err
    }
  }
}

// ──────────────────────────────────────────────────────────────
// Core: decrypt a single record's fields
// ──────────────────────────────────────────────────────────────

async function decryptRecordFields(instance, encryptedFields, modelName) {
  const key = await getCachedKey()

  for (const fieldName of encryptedFields) {
    const value = instance.getDataValue(fieldName)

    // Skip null/undefined/empty
    if (value === null || value === undefined || value === '') continue

    // Only decrypt if it looks encrypted
    if (!isEncrypted(String(value))) continue

    try {
      const decrypted = decrypt(String(value), key)
      instance.setDataValue(fieldName, decrypted)
      auditDecrypt(modelName, fieldName, instance.getDataValue('id') || 'unknown')
    } catch (err) {
      // Log but don't throw - data may be from before encryption was enabled
      auditDecryptFailure(modelName, fieldName, instance.getDataValue('id') || 'unknown', err)
      // Leave value as-is (unencrypted legacy data)
    }
  }
}

// ──────────────────────────────────────────────────────────────
// Sequelize Hooks
// ──────────────────────────────────────────────────────────────

function createEncryptHooks(encryptedFields, modelName) {
  return {
    /**
     * Before Create hook: encrypt fields before INSERT
     */
    async beforeCreate(instance) {
      await encryptRecordFields(instance, encryptedFields, modelName)
    },

    /**
     * After Create hook: decrypt fields so the returned instance is readable
     * (afterFind does NOT fire on create/save operations)
     */
    async afterCreate(instance) {
      await decryptRecordFields(instance, encryptedFields, modelName)
    },

    /**
     * Before Update hook: encrypt fields before UPDATE
     * Only encryptes if the encrypted fields actually changed
     */
    async beforeUpdate(instance) {
      const changedFields = instance.changed()
      if (!changedFields) return

      const fieldsToEncrypt = encryptedFields.filter(f => changedFields.includes(f))
      if (fieldsToEncrypt.length === 0) return

      await encryptRecordFields(instance, fieldsToEncrypt, modelName)
    },

    /**
     * After Update hook: decrypt fields so the returned instance is readable
     * (afterFind does NOT fire on create/save operations)
     */
    async afterUpdate(instance) {
      await decryptRecordFields(instance, encryptedFields, modelName)
    },

    /**
     * Before Bulk Create hook: encrypt fields for bulk inserts
     */
    async beforeBulkCreate(instances) {
      if (!Array.isArray(instances)) return
      for (const instance of instances) {
        await encryptRecordFields(instance, encryptedFields, modelName)
      }
    },

    /**
     * After Find hook: decrypt fields after SELECT
     */
    async afterFind(result) {
      if (!result) return

      const instances = Array.isArray(result) ? result : [result]

      for (const instance of instances) {
        if (instance && typeof instance.getDataValue === 'function') {
          await decryptRecordFields(instance, encryptedFields, modelName)
        }
      }
    },
  }
}

// ──────────────────────────────────────────────────────────────
// Model Mixin: attach encryption to a Sequelize model
// ──────────────────────────────────────────────────────────────

/**
 * Attach transparent encryption to a Sequelize model.
 *
 * @param {object} model - Sequelize model definition
 * @param {string[]} fields - Array of field names to encrypt
 * @param {object} [options] - Additional options
 * @param {boolean} [options.bulkCreate=true] - Enable bulk create encryption
 */
function encryptFields(model, fields, options = {}) {
  const modelName = model.name || 'UnknownModel'
  const hooks = createEncryptHooks(fields, modelName)

  // Register hooks
  model.addHook('beforeCreate', hooks.beforeCreate)
  model.addHook('afterCreate', hooks.afterCreate)
  model.addHook('beforeUpdate', hooks.beforeUpdate)
  model.addHook('afterUpdate', hooks.afterUpdate)
  model.addHook('afterFind', hooks.afterFind)

  if (options.bulkCreate !== false) {
    model.addHook('beforeBulkCreate', hooks.beforeBulkCreate)
  }

  // Store encrypted fields metadata on model for introspection
  model._encryptedFields = fields

  // Add static helper methods
  model.encryptRecord = async (instance) => {
    await encryptRecordFields(instance, fields, modelName)
  }

  model.decryptRecord = async (instance) => {
    await decryptRecordFields(instance, fields, modelName)
  }

  model.decryptRecords = async (instances) => {
    for (const instance of instances) {
      await decryptRecordFields(instance, fields, modelName)
    }
  }

  return model
}

// ──────────────────────────────────────────────────────────────
// Utility: encrypt/decrypt arbitrary data (for API responses, etc.)
// ──────────────────────────────────────────────────────────────

/**
 * Encrypt arbitrary data outside of Sequelize context.
 *
 * @param {string} plaintext
 * @returns {Promise<string>} Base64 encrypted string
 */
async function encryptData(plaintext) {
  const key = await getCachedKey()
  return encrypt(plaintext, key)
}

/**
 * Decrypt arbitrary data outside of Sequelize context.
 *
 * @param {string} encryptedBase64
 * @returns {Promise<string>} Decrypted plaintext
 */
async function decryptData(encryptedBase64) {
  const key = await getCachedKey()
  return decrypt(encryptedBase64, key)
}

// ──────────────────────────────────────────────────────────────
// Utility: decrypt associations (afterFind doesn't fire on includes)
// ──────────────────────────────────────────────────────────────

/**
 * Recursively decrypt all included associations in a Sequelize result.
 * Sequelize's afterFind hook does NOT fire on eagerly-loaded associations,
 * so we must call this manually after queries that use `include`.
 *
 * @param {object|object[]} result - Sequelize query result (single instance or array)
 * @returns {Promise<void>}
 */
async function decryptAssociations(result) {
  const key = await getCachedKey()
  const instances = Array.isArray(result) ? result : [result]

  for (const instance of instances) {
    if (!instance || typeof instance.get !== 'function') continue

    // Get all included association names
    const includes = instance._options?.include
    if (!includes || !Array.isArray(includes)) continue

    for (const include of includes) {
      const assocName = include.as || include.association?.as
      if (!assocName) continue

      const associated = instance.get(assocName)
      if (!associated) continue

      const assocInstances = Array.isArray(associated) ? associated : [associated]

      for (const assoc of assocInstances) {
        if (!assoc || typeof assoc.getDataValue !== 'function') continue

        // Find the model and its encrypted fields
        const assocModel = assoc.constructor
        const encFields = assocModel._encryptedFields
        if (encFields && encFields.length > 0) {
          await decryptRecordFields(assoc, encFields, assocModel.name || 'UnknownModel')
        }

        // Recurse into nested includes
        const nestedIncludes = assoc._options?.include
        if (nestedIncludes && nestedIncludes.length > 0) {
          await decryptAssociations(assoc)
        }
      }
    }
  }
}

module.exports = {
  encryptFields,
  encryptRecordFields,
  decryptRecordFields,
  createEncryptHooks,
  getCachedKey,
  reloadEncryptionKey,
  encryptData,
  decryptData,
  decryptAssociations,
}
