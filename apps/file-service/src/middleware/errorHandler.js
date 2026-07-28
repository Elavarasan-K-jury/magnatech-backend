const { AppError, sendError } = require('@aerospace/shared-utils')
const { ValidationError } = require('sequelize')

const errorHandler = (err, _req, res, _next) => {
  if (err instanceof AppError) {
    return sendError(res, err.message, err.statusCode)
  }

  if (err instanceof ValidationError) {
    const messages = err.errors.map((e) => e.message).join(', ')
    return sendError(res, messages, 400)
  }

  if (err.name === 'UnauthorizedError') {
    return sendError(res, 'Invalid token', 401)
  }

  console.error('Unhandled error:', err)
  return sendError(res, 'Internal server error', 500)
}

module.exports = { errorHandler }
