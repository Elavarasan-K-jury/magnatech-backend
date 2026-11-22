'use strict'

const { verifyToken, isSessionActive, isOrgModeCompatible } = require('@aerospace/shared-utils')
const { config } = require('../config')
const sequelize = require('../config/database')

function errorHandler(err, req, res, _next) {
  // body-parser rejects malformed JSON (entity.parse.failed → 400) or an
  // oversized body (entity.too.large → 413) — must never surface as a 500.
  const isEntity = err.type && String(err.type).startsWith('entity.')
  const statusCode = isEntity ? err.status || 400 : err.statusCode || 500
  const message =
    err.type === 'entity.parse.failed'
      ? 'Malformed JSON in request body'
      : err.message || 'Internal Server Error'
  console.error(`[Notification Error] ${statusCode} ${message}`)
  res.status(statusCode).json({ success: false, message })
}

async function requireAuth(req, res, next) {
  try {
    const authHeader = req.headers.authorization
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ success: false, message: 'Authentication required' })
    }
    const decoded = verifyToken(authHeader.split(' ')[1], config.jwt.secret)
    if (!isOrgModeCompatible(decoded, config.features)) {
      return res.status(401).json({ success: false, message: 'Session expired, please login again' })
    }
    if (!decoded.sid || !(await isSessionActive(sequelize, decoded.sid))) {
      return res.status(401).json({ success: false, message: 'Session expired, please login again' })
    }
    req.user = { id: decoded.id, email: decoded.email, roleSlug: decoded.roleSlug || '', permissions: decoded.permissions || [], sid: decoded.sid }
    next()
  } catch {
    res.status(401).json({ success: false, message: 'Invalid or expired token' })
  }
}

function requireInternal(req, res, next) {
  const key = req.headers['x-api-key']
  if (!key || key !== config.internalApiKey) {
    return res.status(401).json({ success: false, message: 'Unauthorized' })
  }
  next()
}

module.exports = { errorHandler, requireAuth, requireInternal }
