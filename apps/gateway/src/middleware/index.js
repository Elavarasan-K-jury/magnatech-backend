function errorHandler(err, _req, res, _next) {
  console.error('Unhandled error:', err)
  res.status(err.status || 500).json({
    success: false,
    error: err.message || 'Internal Server Error',
  })
}

module.exports = { errorHandler }
