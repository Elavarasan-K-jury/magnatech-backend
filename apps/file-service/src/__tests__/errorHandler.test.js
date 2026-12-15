const { errorHandler } = require('../middleware/errorHandler')

function mockResponse() {
  const res = {}
  res.status = jest.fn().mockReturnValue(res)
  res.json = jest.fn().mockReturnValue(res)
  return res
}

describe('File upload error handler', () => {
  it('returns a 413 message when the file exceeds the size limit', () => {
    const err = Object.assign(new Error('File too large'), {
      name: 'MulterError',
      code: 'LIMIT_FILE_SIZE',
    })
    const res = mockResponse()

    errorHandler(err, {}, res, jest.fn())

    expect(res.status).toHaveBeenCalledWith(413)
    expect(res.json).toHaveBeenCalledWith({
      success: false,
      message: 'File is too large. Maximum allowed size is 100 MB.',
      error: undefined,
    })
  })

  it('returns a 400 message for other multer errors', () => {
    const err = Object.assign(new Error('Unexpected field'), {
      name: 'MulterError',
      code: 'LIMIT_UNEXPECTED_FILE',
    })
    const res = mockResponse()

    errorHandler(err, {}, res, jest.fn())

    expect(res.status).toHaveBeenCalledWith(400)
    expect(res.json).toHaveBeenCalledWith({
      success: false,
      message: 'Unexpected field',
      error: undefined,
    })
  })
})
