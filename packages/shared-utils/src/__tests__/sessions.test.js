'use strict'

const mockRedis = {
  get: jest.fn().mockResolvedValue(null),
  set: jest.fn().mockResolvedValue('OK'),
  del: jest.fn().mockResolvedValue(1),
  ttl: jest.fn().mockResolvedValue(-2),
}

jest.mock('../redis', () => ({
  redisGet: jest.fn().mockResolvedValue(null),
  redisSet: jest.fn().mockResolvedValue(true),
  redisDel: jest.fn().mockResolvedValue(),
  getRedisClient: () => mockRedis,
}))

const {
  startExclusiveSession,
  revokeAllUserSessions,
  invalidateSessionVerdicts,
} = require('../sessions')

function fakeSequelize({ passwordHash = 'current-hash', sessionIds = [] } = {}) {
  const transaction = {
    commit: jest.fn().mockResolvedValue(),
    rollback: jest.fn().mockResolvedValue(),
  }
  const sequelize = {
    transaction: jest.fn().mockResolvedValue(transaction),
    query: jest.fn().mockImplementation((sql) => {
      if (sql.includes('pg_advisory_xact_lock')) return Promise.resolve([[]])
      if (sql.includes('SELECT password_hash')) return Promise.resolve([[{ password_hash: passwordHash }]])
      if (sql.includes('SELECT id FROM auth_sessions')) return Promise.resolve([sessionIds.map((id) => ({ id }))])
      if (sql.includes('INSERT INTO auth_sessions')) return Promise.resolve([[], 1])
      if (sql.includes('UPDATE auth_sessions')) return Promise.resolve([[], 1])
      return Promise.resolve([[], 0])
    }),
  }
  return { sequelize, transaction }
}

describe('single-session registry', () => {
  test('rejects session issuance when the password hash changed after verification', async () => {
    const { sequelize, transaction } = fakeSequelize({ passwordHash: 'new-hash' })

    await expect(startExclusiveSession(sequelize, {
      sid: 'session-1',
      userId: 'user-1',
      accessToken: 'access',
      refreshToken: 'refresh',
      expectedPasswordHash: 'old-hash',
    })).rejects.toMatchObject({ statusCode: 401 })

    expect(transaction.rollback).toHaveBeenCalled()
    expect(transaction.commit).not.toHaveBeenCalled()
    expect(sequelize.query.mock.calls.some(([sql]) => sql.includes('INSERT INTO auth_sessions'))).toBe(false)
  })

  test('issues the session when the verified hash is still current', async () => {
    const { sequelize, transaction } = fakeSequelize({ passwordHash: 'current-hash' })

    const result = await startExclusiveSession(sequelize, {
      sid: 'session-1',
      userId: 'user-1',
      accessToken: 'access',
      refreshToken: 'refresh',
      expectedPasswordHash: 'current-hash',
    })

    expect(result.sid).toBe('session-1')
    expect(transaction.commit).toHaveBeenCalled()
    expect(transaction.rollback).not.toHaveBeenCalled()
  })

  test('revokes all sessions under the same per-user advisory lock', async () => {
    const { sequelize } = fakeSequelize({ sessionIds: ['old-1', 'old-2'] })
    const transaction = { commit: jest.fn(), rollback: jest.fn() }

    const ids = await revokeAllUserSessions(sequelize, 'user-1', { transaction })

    expect(ids).toEqual(['old-1', 'old-2'])
    expect(sequelize.query).toHaveBeenCalledWith(
      expect.stringContaining('pg_advisory_xact_lock'),
      expect.objectContaining({ bind: ['session:user-1'], transaction })
    )
  })

  test('strict cache invalidation rejects Redis failures', async () => {
    mockRedis.del.mockRejectedValueOnce(new Error('redis unavailable'))

    await expect(invalidateSessionVerdicts(['session-1'])).rejects.toThrow('redis unavailable')
    expect(mockRedis.del).toHaveBeenCalledWith('session:session-1')
  })
})
