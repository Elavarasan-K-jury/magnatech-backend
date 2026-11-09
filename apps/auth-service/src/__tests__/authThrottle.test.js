'use strict'

const mockRedis = {
  ttl: jest.fn(),
  incr: jest.fn(),
  expire: jest.fn(),
  eval: jest.fn(),
  del: jest.fn(),
}

jest.mock('@aerospace/shared-utils', () => ({
  getRedisClient: () => mockRedis,
  AppError: class AppError extends Error {
    constructor(statusCode, message) {
      super(message)
      this.statusCode = statusCode
    }
  },
}))

const {
  checkLoginAllowed,
  consumeOtpSend,
  recordLoginFailure,
  checkOtpVerifyAllowed,
} = require('../utils/authThrottle')

describe('account throttling', () => {
  beforeEach(() => jest.clearAllMocks())

  test('rejects while a lock is active', async () => {
    mockRedis.ttl.mockResolvedValueOnce(90)
    await expect(checkLoginAllowed('User@Example.com')).rejects.toMatchObject({
      statusCode: 429,
      retryAfterSeconds: 90,
    })
  })

  test('fails open when Redis cannot be read', async () => {
    mockRedis.ttl.mockRejectedValue(new Error('redis down'))
    await expect(checkLoginAllowed('user@example.com')).resolves.toBeUndefined()
    await expect(checkOtpVerifyAllowed('user@example.com')).resolves.toBeUndefined()
  })

  test('fails open when the OTP counter cannot be written', async () => {
    mockRedis.incr.mockRejectedValue(new Error('redis down'))
    await expect(consumeOtpSend('user@example.com')).resolves.toBeUndefined()
  })

  test('fails open when a failure cannot be recorded', async () => {
    mockRedis.eval.mockRejectedValue(new Error('redis down'))
    await expect(recordLoginFailure('user@example.com')).resolves.toBeUndefined()
  })

  test('hashes account identifiers instead of exposing emails', async () => {
    mockRedis.ttl.mockResolvedValueOnce(0)
    await checkLoginAllowed('user@example.com')
    expect(mockRedis.ttl.mock.calls[0][0]).toMatch(/^auth:throttle:login-lock:[a-f0-9]{64}$/)
    expect(mockRedis.ttl.mock.calls[0][0]).not.toContain('user@example.com')
  })
})
