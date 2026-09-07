'use strict'

function errorHandler(err, req, res, _next) {
  const statusCode = err.statusCode || 500
  const message = err.message || 'Internal Server Error'
  console.error(`[Notification Error] ${statusCode} ${message}`)
  res.status(statusCode).json({ success: false, message })
}

module.exports = { errorHandler }
