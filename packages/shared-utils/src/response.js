function sendSuccess(res, data, message = 'Success', statusCode = 200) {
  res.status(statusCode).json({ success: true, message, data })
}

function sendError(res, message, statusCode = 400, error) {
  res.status(statusCode).json({ success: false, message, error })
}

function sendPaginated(res, data, meta, message = 'Success') {
  res.status(200).json({ success: true, message, data, meta })
}

module.exports = { sendSuccess, sendError, sendPaginated }
