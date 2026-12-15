const { AppError, sendError } = require('@aerospace/shared-utils')
const { ValidationError } = require('sequelize')
const { MAX_FILE_SIZE_MB } = require('../config')

const errorHandler = (err, _req, res, _next) => {
  if (err instanceof AppError) {
    return sendError(res, err.message, err.statusCode)
  }

  if (err.name === 'MulterError') {
    const message = err.code === 'LIMIT_FILE_SIZE'
      ? `File is too large. Maximum allowed size is ${MAX_FILE_SIZE_MB} MB.`
      : err.message
    return sendError(res, message, err.code === 'LIMIT_FILE_SIZE' ? 413 : 400)
  }

  if (err instanceof ValidationError) {
    const messages = err.errors.map((e) => e.message).join(', ')
    return sendError(res, messages, 400)
  }

  if (err.name === 'UnauthorizedError') {
    return sendError(res, 'Invalid token', 401)
  }

  // body-parser rejects malformed JSON (entity.parse.failed → 400) or an
  // oversized body (entity.too.large → 413) — must never surface as a 500.
  if (err.type && String(err.type).startsWith('entity.')) {
    const message =
      err.type === 'entity.parse.failed'
        ? 'Malformed JSON in request body'
        : err.message || 'Invalid request body'
    return sendError(res, message, err.status || 400)
  }

  console.error('Unhandled error:', err)
  return sendError(res, 'Internal server error', 500)
}

module.exports = { errorHandler }
