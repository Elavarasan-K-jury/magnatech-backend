const { hashPassword, verifyPassword } = require('./password')
const { signToken, verifyToken } = require('./jwt')
const { sendSuccess, sendError, sendPaginated } = require('./response')
const { AppError, NotFoundError, UnauthorizedError, ForbiddenError, ValidationError } = require('./errors')
const { createSequelizeConnection } = require('./database')
const { getRedisClient, closeRedis, redisGet, redisSet, redisDel, redisExpire } = require('./redis')
const { createCachedResource } = require('./crossServiceCache')
const { setInternalApiKey, getInternalApiConfig, callInternalApi } = require('./internalApiClient')
const { configurePermissionMiddleware, requirePermission } = require('./requirePermission')

module.exports = {
  hashPassword, verifyPassword,
  signToken, verifyToken,
  sendSuccess, sendError, sendPaginated,
  AppError, NotFoundError, UnauthorizedError, ForbiddenError, ValidationError,
  createSequelizeConnection,
getRedisClient, closeRedis, redisGet, redisSet, redisDel, redisExpire,
  createCachedResource,
  setInternalApiKey, getInternalApiConfig, callInternalApi,
  configurePermissionMiddleware, requirePermission,
}