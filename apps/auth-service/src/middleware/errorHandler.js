const { AppError, sendError } = require('@aerospace/shared-utils')
const { ValidationError } = require('sequelize')

const errorHandler = (err, _req, res, _next) => {
  if (err instanceof AppError) {
    if (err.retryAfterSeconds) res.set('Retry-After', String(err.retryAfterSeconds))
    return sendError(res, err.message, err.statusCode)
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
