const { hashPassword, verifyPassword, needsPasswordRehash, isBcryptHash, isArgon2Hash, isArgon2idHash, PASSWORD_HASH_CONFIG } = require('./password')
const { signToken, verifyToken } = require('./jwt')
const { sendSuccess, sendError, sendPaginated } = require('./response')
const { AppError, NotFoundError, UnauthorizedError, ForbiddenError, ValidationError } = require('./errors')
const { createSequelizeConnection } = require('./database')
const { getRedisClient, closeRedis, redisGet, redisSet, redisDel, redisExpire } = require('./redis')
const { createCachedResource } = require('./crossServiceCache')
const { setInternalApiKey, getInternalApiConfig, callInternalApi } = require('./internalApiClient')
const { resolveDocumentSeries } = require('./documentSeries')
const { notifyInApp } = require('./notify')
const { configurePermissionMiddleware, requirePermission } = require('./requirePermission')
const { emitEvent, getProducer, createConsumer, disconnectProducer } = require('./kafkaProducer')

// Encryption (AES-256-GCM)
const { encrypt, decrypt, isEncrypted } = require('./crypto')
const { KMSProvider, initKeyProvider, getKeyProvider, getEncryptionKey } = require('./keyProvider')
const { encryptFields, encryptData, decryptData, reloadEncryptionKey, decryptAssociations } = require('./sequelizeEncrypt')
const {
  auditEncrypt, auditDecrypt, auditDecryptFailure, auditError, auditInit,
  startAuditFlush, stopAuditFlush,
} = require('./cryptoAudit')

// Redis Cache Middleware
const { cacheMiddleware, invalidateCache, cacheGet, cacheSet, cacheDel, cacheInvalidatePattern } = require('./cacheMiddleware')

// Database migrations (Umzug)
const { createServiceMigrator, runServiceMigrations, serviceMigrationStatus, revertServiceMigration, baselineServiceMigrations } = require('./migrations')

// Plant context (X-Plant-Id resolution)
const { resolvePlantContext, attachPlantContext, requirePlantContext, isOrgModeCompatible, getPlantContext, runWithPlantContext, getPlantCode, getPlantSqlFilter } = require('./plantContext')
const { registerPlantScopeHooks, NO_PLANT_ID } = require('./plantScopeHooks')

// List-pagination clamp (limit/page guard)
const { clampQueryLimits, MAX_LIMIT } = require('./pagination')

// Single-session registry (auth_sessions)
const {
  hashToken: hashSessionToken,
  startExclusiveSession,
  isSessionActive,
  isRefreshTokenActive,
  touchSessionAfterRefresh,
  revokeSession,
  revokeAllUserSessions,
  invalidateSessionVerdicts,
} = require('./sessions')

module.exports = {
  hashPassword, verifyPassword, needsPasswordRehash, isBcryptHash, isArgon2Hash, isArgon2idHash, PASSWORD_HASH_CONFIG,
  signToken, verifyToken,
  sendSuccess, sendError, sendPaginated,
  AppError, NotFoundError, UnauthorizedError, ForbiddenError, ValidationError,
  createSequelizeConnection,
  getRedisClient, closeRedis, redisGet, redisSet, redisDel, redisExpire,
  createCachedResource,
  setInternalApiKey, getInternalApiConfig, callInternalApi, resolveDocumentSeries, notifyInApp,
  configurePermissionMiddleware, requirePermission,

  // Kafka Producer
  emitEvent, getProducer, createConsumer, disconnectProducer,

  // AES-256-GCM Encryption
  encrypt, decrypt, isEncrypted,
  KMSProvider, initKeyProvider, getKeyProvider, getEncryptionKey,
  encryptFields, encryptData, decryptData, reloadEncryptionKey, decryptAssociations,
  auditEncrypt, auditDecrypt, auditDecryptFailure, auditError, auditInit,
  startAuditFlush, stopAuditFlush,

  // Redis Cache Middleware
  cacheMiddleware, invalidateCache, cacheGet, cacheSet, cacheDel, cacheInvalidatePattern,

  // Database migrations
  createServiceMigrator, runServiceMigrations, serviceMigrationStatus, revertServiceMigration, baselineServiceMigrations,

  // Plant context
  resolvePlantContext, attachPlantContext, requirePlantContext, isOrgModeCompatible, getPlantContext, runWithPlantContext, getPlantCode, getPlantSqlFilter,
  registerPlantScopeHooks, NO_PLANT_ID,

  // List-pagination clamp
  clampQueryLimits, MAX_LIMIT,

  // Single-session registry
  hashSessionToken, startExclusiveSession, isSessionActive, isRefreshTokenActive, touchSessionAfterRefresh, revokeSession, revokeAllUserSessions, invalidateSessionVerdicts,
}