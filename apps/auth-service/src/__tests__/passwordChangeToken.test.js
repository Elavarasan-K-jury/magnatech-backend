'use strict'

const mockRedis = {
  set: jest.fn().mockResolvedValue('OK'),
  eval: jest.fn().mockResolvedValue(null),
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

const { createPasswordChangeToken, consumePasswordChangeToken } = require('../utils/passwordChangeToken')

describe('password-change tokens', () => {
  beforeEach(() => jest.clearAllMocks())

  test('stores only a hashed token key and the credential version', async () => {
    const { token } = await createPasswordChangeToken({ id: 'user-1', passwordHash: 'hash-1' })

    expect(token).toHaveLength(43)
    const [key, value, mode, ttl] = mockRedis.set.mock.calls[0]
    expect(key).toMatch(/^pwdchange:[a-f0-9]{64}$/)
    expect(key).not.toContain(token)
    expect(JSON.parse(value)).toEqual({ userId: 'user-1', passwordHash: 'hash-1' })
    expect(mode).toBe('EX')
    expect(ttl).toBe(600)
  })

  test('consumes a token atomically and returns its payload', async () => {
    mockRedis.eval.mockResolvedValueOnce(JSON.stringify({ userId: 'user-1', passwordHash: 'hash-1' }))

    await expect(consumePasswordChangeToken('opaque-token')).resolves.toEqual({
      userId: 'user-1',
      passwordHash: 'hash-1',
    })
    expect(mockRedis.eval).toHaveBeenCalledWith(
      expect.stringContaining("redis.call('GET'"),
      1,
      expect.stringMatching(/^pwdchange:[a-f0-9]{64}$/)
    )
  })

  test('returns null for expired or malformed tokens', async () => {
    mockRedis.eval.mockResolvedValueOnce(null)
    await expect(consumePasswordChangeToken('expired')).resolves.toBeNull()

    mockRedis.eval.mockResolvedValueOnce('not-json')
    await expect(consumePasswordChangeToken('malformed')).resolves.toBeNull()
  })
})
