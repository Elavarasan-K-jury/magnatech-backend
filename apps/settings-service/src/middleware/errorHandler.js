const { AppError, sendError } = require('@aerospace/shared-utils')

function errorHandler(err, _req, res, _next) {
  if (err instanceof AppError) {
    return sendError(res, err.message, err.statusCode)
  }
  console.error('Unhandled error:', err)
  sendError(res, 'Internal server error', 500)
}

module.exports = { errorHandler }
