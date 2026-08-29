'use strict'

/**
 * Cryptographic Operations Audit Logger
 *
 * NIST SP 800-171 / CMMC Compliance:
 * - Logs all encryption/decryption operations with metadata
 * - Never logs plaintext or key material
 * - Structured audit events for SIEM integration
 * - Retention policy for audit trail
 *
 * Events logged:
 * - CRYPTO_ENCRYPT: Field encryption operation
 * - CRYPTO_DECRYPT: Field decryption operation
 * - CRYPTO_KEY_ACCESS: Key material access
 * - CRYPTO_KEY_ROTATION: Key rotation event
 * - CRYPTO_ERROR: Failed cryptographic operation
 * - CRYPTO_INIT: Encryption subsystem initialization
 */

// In-memory audit buffer (flushed periodically or on threshold)
const auditBuffer = []
const MAX_BUFFER_SIZE = 100
const FLUSH_INTERVAL_MS = 60000 // 1 minute

let flushTimer = null

/**
 * Severity levels for crypto audit events
 */
const Severity = {
  INFO: 'INFO',
  WARNING: 'WARNING',
  ERROR: 'ERROR',
  CRITICAL: 'CRITICAL',
}

/**
 * Crypto audit event types
 */
const EventType = {
  ENCRYPT: 'CRYPTO_ENCRYPT',
  DECRYPT: 'CRYPTO_DECRYPT',
  KEY_ACCESS: 'CRYPTO_KEY_ACCESS',
  KEY_ROTATION: 'CRYPTO_KEY_ROTATION',
  ERROR: 'CRYPTO_ERROR',
  INIT: 'CRYPTO_INIT',
  DECRYPT_FAILURE: 'CRYPTO_DECRYPT_FAILURE',
}

/**
 * Create a structured audit event.
 *
 * @param {string} eventType - One of EventType values
 * @param {object} metadata - Additional context (no secrets!)
 * @param {string} [severity=Severity.INFO]
 * @returns {object} Structured audit event
 */
function createAuditEvent(eventType, metadata = {}, severity = Severity.INFO) {
  return {
    timestamp: new Date().toISOString(),
    eventType,
    severity,
    service: process.env.SERVICE_NAME || 'unknown',
    pid: process.pid,
    hostname: require('os').hostname(),
    // Sanitize metadata - never include keys or plaintext
    ...sanitizeMetadata(metadata),
  }
}

/**
 * Sanitize audit metadata to ensure no secrets leak.
 * Strips key material, passwords, plaintext, and tokens.
 */
function sanitizeMetadata(data) {
  const sensitiveKeys = [
    'key', 'secret', 'password', 'plaintext', 'token',
    'encryptionKey', 'apiKey', 'authTag', 'privateKey',
    'credential', 'accessKey', 'secretKey',
  ]

  const sanitized = {}
  for (const [k, v] of Object.entries(data)) {
    const lowerKey = k.toLowerCase()
    if (sensitiveKeys.some(sk => lowerKey.includes(sk.toLowerCase()))) {
      sanitized[k] = '[REDACTED]'
    } else if (typeof v === 'object' && v !== null) {
      sanitized[k] = sanitizeMetadata(v)
    } else {
      sanitized[k] = v
    }
  }
  return sanitized
}

/**
 * Write an audit event.
 *
 * @param {string} eventType
 * @param {object} metadata
 * @param {string} [severity]
 */
function auditLog(eventType, metadata = {}, severity = Severity.INFO) {
  const event = createAuditEvent(eventType, metadata, severity)

  // Always write to stdout (structured JSON for log aggregators)
  const logLine = JSON.stringify(event)

  if (severity === Severity.ERROR || severity === Severity.CRITICAL) {
    process.stderr.write(logLine + '\n')
  } else {
    process.stdout.write(logLine + '\n')
  }

  // Buffer for batch flush (optional persistence)
  auditBuffer.push(event)
  if (auditBuffer.length >= MAX_BUFFER_SIZE) {
    flushAuditBuffer()
  }

  return event
}

/**
 * Flush audit buffer to persistent storage.
 * Override this with your audit persistence backend.
 */
function flushAuditBuffer() {
  if (auditBuffer.length === 0) return

  const events = auditBuffer.splice(0)

  // Default: already written to stdout
  // For production, override with your audit sink:
  // - Database audit_log table
  // - SIEM webhook
  // - File-based audit trail
  // - CloudWatch / Splunk / ELK
  return events
}

/**
 * Start periodic audit buffer flush.
 */
function startAuditFlush() {
  if (flushTimer) return
  flushTimer = setInterval(flushAuditBuffer, FLUSH_INTERVAL_MS)
  flushTimer.unref() // Don't keep process alive for audit flush
}

/**
 * Stop periodic audit buffer flush.
 */
function stopAuditFlush() {
  if (flushTimer) {
    clearInterval(flushTimer)
    flushTimer = null
  }
  flushAuditBuffer()
}

// ──────────────────────────────────────────────────────────────
// Convenience wrappers
// ──────────────────────────────────────────────────────────────

function auditEncrypt(modelName, fieldName, recordId) {
  return auditLog(EventType.ENCRYPT, {
    model: modelName,
    field: fieldName,
    recordId,
  })
}

function auditDecrypt(modelName, fieldName, recordId) {
  return auditLog(EventType.DECRYPT, {
    model: modelName,
    field: fieldName,
    recordId,
  })
}

function auditDecryptFailure(modelName, fieldName, recordId, error) {
  return auditLog(EventType.DECRYPT_FAILURE, {
    model: modelName,
    field: fieldName,
    recordId,
    error: error.message,
  }, Severity.ERROR)
}

function auditKeyAccess(operation, keyId) {
  return auditLog(EventType.KEY_ACCESS, {
    operation,
    keyId,
  })
}

function auditKeyRotation(oldKeyId, newKeyId) {
  return auditLog(EventType.KEY_ROTATION, {
    oldKeyId,
    newKeyId,
  }, Severity.WARNING)
}

function auditError(operation, error, context = {}) {
  return auditLog(EventType.ERROR, {
    operation,
    error: error.message,
    stack: process.env.NODE_ENV === 'development' ? error.stack : undefined,
    ...context,
  }, Severity.ERROR)
}

function auditInit(provider, keyId) {
  return auditLog(EventType.INIT, {
    provider,
    keyId,
  })
}

module.exports = {
  Severity,
  EventType,
  auditLog,
  auditEncrypt,
  auditDecrypt,
  auditDecryptFailure,
  auditKeyAccess,
  auditKeyRotation,
  auditError,
  auditInit,
  flushAuditBuffer,
  startAuditFlush,
  stopAuditFlush,
  createAuditEvent,
  sanitizeMetadata,
}
