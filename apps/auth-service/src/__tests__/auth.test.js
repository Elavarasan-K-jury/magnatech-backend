const request = require('supertest')
const express = require('express')
const bcrypt = require('bcrypt')

const ARGON2_HASH = '$argon2id$v=19$m=19456,t=2,p=1$c2FsdHNhbHRzYWx0c2FsdA$ZGlnZXN0ZGlnZXN0ZGlnZXN0ZGlnZXN0ZGlnZXN0ZGlnZXN0'

const mockUser = {
  id: 'user-uuid', email: 'test@aerospace.com',
  roleId: 'role-uuid', roleSlug: 'system-admin',
  departmentId: 'dept-uuid', isActive: true,
  permissions: ['SYSTEM_ADMIN', 'USERS_VIEW'],
  update: jest.fn().mockResolvedValue(true),
  toJSON: function () { return { id: this.id, email: this.email } },
}

jest.mock('../middleware', () => ({
  authenticate: (req, res, next) => { req.user = mockUser; next() },
  requirePermission: () => (req, res, next) => next(),
  requireMultiLevelOrg: (_req, _res, next) => next(),
  cacheMiddleware: () => (req, res, next) => next(),
  invalidateCache: () => (req, res, next) => next(),
  getRedisClient: () => ({ scan: jest.fn().mockResolvedValue(['0', []]), del: jest.fn().mockResolvedValue(0), get: jest.fn(), set: jest.fn() }),
  redisDel: jest.fn().mockResolvedValue(),
  redisGet: jest.fn().mockResolvedValue(null),
  redisSet: jest.fn().mockResolvedValue('OK'),
  decryptAssociations: jest.fn(),
  emitEvent: jest.fn().mockResolvedValue(),
  verifyJwt: jest.fn().mockReturnValue({ id: 'user-uuid' }),
  verifyRefreshToken: jest.fn().mockReturnValue({ id: 'user-uuid' }),
  generateOtp: jest.fn().mockReturnValue('123456'),
  sendEmail: jest.fn().mockResolvedValue(),
  requireRole: () => (req, res, next) => next(),
  validateZod: () => (req, res, next) => next(),
  errorHandler: (err, _req, res, _next) => {
    console.error('Unhandled error:', err)
    const status = err.statusCode || err.status || 500
    if (err.retryAfterSeconds) res.set('Retry-After', String(err.retryAfterSeconds))
    res.status(status).json({ success: false, error: err.message || 'Internal Server Error' })
  },
}))

jest.mock('../models', () => ({
  sequelize: { authenticate: jest.fn(), transaction: jest.fn() },
  User: {
    create: jest.fn(), findByPk: jest.fn(), findOne: jest.fn(), update: jest.fn(),
    findAndCountAll: jest.fn(), findAll: jest.fn(),
  },
  Role: {
    create: jest.fn(), findByPk: jest.fn(), findOne: jest.fn(),
    findAndCountAll: jest.fn(), findAll: jest.fn(),
  },
  Permission: {
    create: jest.fn(), findByPk: jest.fn(),
    findAndCountAll: jest.fn(), findAll: jest.fn(),
  },
  Department: {
    create: jest.fn(), findByPk: jest.fn(), findOne: jest.fn(),
    findAndCountAll: jest.fn(), findAll: jest.fn(),
  },
  RolePermission: { create: jest.fn(), findAll: jest.fn().mockResolvedValue([]) },
  UserPermission: { create: jest.fn(), findAll: jest.fn().mockResolvedValue([]) },
  LoginLog: { create: jest.fn(), findAndCountAll: jest.fn() },
  StorageConfig: {
    create: jest.fn(), findByPk: jest.fn(), findOne: jest.fn(),
    findAll: jest.fn(), update: jest.fn(),
  },
  Plant: {
    create: jest.fn(), findByPk: jest.fn(), findOne: jest.fn(),
    findAll: jest.fn().mockResolvedValue([]), update: jest.fn(), count: jest.fn(),
  },
  UserPlantAssignment: {
    create: jest.fn(), bulkCreate: jest.fn(), update: jest.fn(),
    findAll: jest.fn().mockResolvedValue([]), findOne: jest.fn(),
    destroy: jest.fn(), count: jest.fn(),
  },
}))

jest.mock('@aerospace/shared-utils', () => {
  const deepStub = new Proxy(function deepStub() {}, { get: (t, k) => (k === 'then' ? undefined : deepStub), apply: () => deepStub })
  return {
  setInternalApiKey: jest.fn(),
  sendSuccess: (res, data, message = 'Success', statusCode = 200) =>
    res.status(statusCode).json({ success: true, message, data }),
  sendError: (res, message, statusCode = 400) =>
    res.status(statusCode).json({ success: false, message }),
  sendPaginated: (res, data, total, page, limit) =>
    res.status(200).json({ success: true, data, pagination: { total, page, limit } }),
  hashPassword: jest.fn().mockResolvedValue(ARGON2_HASH),
  verifyPassword: jest.fn().mockResolvedValue(true),
  needsPasswordRehash: jest.fn().mockReturnValue(false),
  signToken: jest.fn().mockReturnValue('mock-access-token'),
  signRefreshToken: jest.fn().mockReturnValue('mock-refresh-token'),
  verifyToken: jest.fn().mockReturnValue({ id: 'user-uuid', email: 'test@aerospace.com', roleSlug: 'system-admin', permissions: [] }),
  requirePermission: () => (req, res, next) => next(),
  cacheMiddleware: () => (req, res, next) => next(),
  invalidateCache: () => (req, res, next) => next(),
  getRedisClient: () => ({ scan: jest.fn().mockResolvedValue(['0', []]), del: jest.fn().mockResolvedValue(0), get: jest.fn(), set: jest.fn() }),
  redisDel: jest.fn().mockResolvedValue(),
  redisGet: jest.fn().mockResolvedValue(null),
  redisSet: jest.fn().mockResolvedValue('OK'),
  // Single-session registry (auth_sessions)
  startExclusiveSession: jest.fn().mockResolvedValue({ sid: 'test-sid', revokedSids: [] }),
  isSessionActive: jest.fn().mockResolvedValue(true),
  isRefreshTokenActive: jest.fn().mockResolvedValue(true),
  touchSessionAfterRefresh: jest.fn().mockResolvedValue(),
  revokeSession: jest.fn().mockResolvedValue(true),
  revokeAllUserSessions: jest.fn().mockResolvedValue([]),
  invalidateSessionVerdicts: jest.fn().mockResolvedValue(),
  hashSessionToken: jest.fn().mockReturnValue('hash'),
  decryptAssociations: jest.fn(),
  emitEvent: jest.fn().mockResolvedValue(),
  verifyJwt: jest.fn().mockReturnValue({ id: 'user-uuid' }),
  verifyRefreshToken: jest.fn().mockReturnValue({ id: 'user-uuid' }),
  generateOtp: jest.fn().mockReturnValue('123456'),
  sendEmail: jest.fn().mockResolvedValue(),
  AppError: class extends Error { constructor(statusCode, message) { super(message); this.name = 'AppError'; this.statusCode = statusCode } },
  NotFoundError: class extends Error { constructor(resource = 'Resource') { super(`${resource} not found`); this.name = 'NotFoundError'; this.statusCode = 404 } },
  createSequelizeConnection: () => deepStub,
  }
})

jest.mock('../utils/tempPassword', () => ({
  generateTemporaryPassword: jest.fn().mockReturnValue('Generated-Temp-Pass!'),
}))

jest.mock('../utils/passwordChangeToken', () => ({
  createPasswordChangeToken: jest.fn().mockResolvedValue({ token: 'change-token', expiresIn: 600 }),
  consumePasswordChangeToken: jest.fn().mockResolvedValue(null),
}))

jest.mock('../utils/authThrottle', () => ({
  checkLoginAllowed: jest.fn().mockResolvedValue(),
  recordLoginFailure: jest.fn().mockResolvedValue(),
  clearLoginFailures: jest.fn().mockResolvedValue(),
  consumeOtpSend: jest.fn().mockResolvedValue(),
  checkOtpVerifyAllowed: jest.fn().mockResolvedValue(),
  recordOtpVerifyFailure: jest.fn().mockResolvedValue(),
  clearOtpVerifyFailures: jest.fn().mockResolvedValue(),
}))

jest.mock('../utils/kafka', () => ({
  emitEvent: jest.fn().mockResolvedValue(),
  TOPICS: { STORAGE_CONFIG_UPDATED: 'storage-config-updated' },
}))

const { User, Role, Department, Permission, StorageConfig } = require('../models')

describe('Auth Service', () => {
  let app

  beforeAll(() => {
    app = express()
    app.use(express.json())
    app.use('/api', require('../routes'))
    app.use(require('../middleware').errorHandler)
  })

  beforeEach(() => {
    jest.clearAllMocks()
    User.findByPk.mockResolvedValue(mockUser)
    User.findOne.mockResolvedValue(null)
    User.findAll.mockResolvedValue([])
    User.create.mockImplementation((data) => Promise.resolve({
      id: 'new-id', ...data,
      update: jest.fn().mockResolvedValue(true),
      toJSON: function () { return this },
    }))
    Role.findAll.mockResolvedValue([])
    Department.findAll.mockResolvedValue([])
    Permission.findAll.mockResolvedValue([])
    const models = require('../models')
    models.RolePermission.findAll.mockResolvedValue([])
    models.UserPermission.findAll.mockResolvedValue([])
    models.Plant.findAll.mockResolvedValue([{ id: 'plant-uuid', name: 'Main Plant', code: 'MAIN', isActive: true, isHeadquarters: true }])
    models.UserPlantAssignment.findAll.mockResolvedValue([])
    const { hashPassword, verifyPassword, needsPasswordRehash, revokeAllUserSessions, invalidateSessionVerdicts } = require('@aerospace/shared-utils')
    hashPassword.mockResolvedValue(ARGON2_HASH)
    verifyPassword.mockResolvedValue(true)
    needsPasswordRehash.mockReturnValue(false)
    revokeAllUserSessions.mockResolvedValue([])
    invalidateSessionVerdicts.mockResolvedValue()
    User.update.mockResolvedValue([1])
    models.sequelize.transaction.mockResolvedValue({
      commit: jest.fn().mockResolvedValue(),
      rollback: jest.fn().mockResolvedValue(),
    })
    const throttle = require('../utils/authThrottle')
    throttle.checkLoginAllowed.mockResolvedValue()
    throttle.recordLoginFailure.mockResolvedValue()
    throttle.clearLoginFailures.mockResolvedValue()
    throttle.consumeOtpSend.mockResolvedValue()
    throttle.checkOtpVerifyAllowed.mockResolvedValue()
    throttle.recordOtpVerifyFailure.mockResolvedValue()
    throttle.clearOtpVerifyFailures.mockResolvedValue()
    const { generateTemporaryPassword } = require('../utils/tempPassword')
    generateTemporaryPassword.mockReturnValue('Generated-Temp-Pass!')
    const passwordChangeToken = require('../utils/passwordChangeToken')
    passwordChangeToken.createPasswordChangeToken.mockResolvedValue({ token: 'change-token', expiresIn: 600 })
    passwordChangeToken.consumePasswordChangeToken.mockResolvedValue(null)
  })

  describe('GET /api/health', () => {
    it('should return health status', async () => {
      const res = await request(app).get('/api/health')
      expect(res.status).toBe(200)
      expect(res.body.status).toBe('ok')
      expect(res.body.service).toBe('auth-service')
    })
  })

  describe('POST /api/auth/login', () => {
    it('should login successfully', async () => {
      const { verifyPassword } = require('@aerospace/shared-utils')
      verifyPassword.mockResolvedValue(true)
      User.findOne.mockResolvedValue({
        id: 'user-uuid', email: 'test@aerospace.com', isActive: true, roleId: 'role-uuid', passwordHash: 'hash',
        role: { id: 'role-uuid', slug: 'system-admin' },
        update: jest.fn().mockResolvedValue(true),
        toJSON: function () { return { id: this.id, email: this.email } },
      })
      User.findByPk.mockResolvedValue({
        id: 'user-uuid', roleId: 'role-uuid',
      })
      const res = await request(app)
        .post('/api/auth/login')
        .send({ email: 'test@aerospace.com', password: 'password123' })
      expect(res.status).toBe(200)
      expect(res.body.success).toBe(true)
      const { startExclusiveSession } = require('@aerospace/shared-utils')
      expect(startExclusiveSession).toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({ expectedPasswordHash: 'hash' })
      )
    })

    it('should return 401 for invalid password', async () => {
      const { verifyPassword } = require('@aerospace/shared-utils')
      verifyPassword.mockResolvedValue(false)
      User.findOne.mockResolvedValue({
        id: 'user-uuid', isActive: true, passwordHash: 'hash',
        update: jest.fn(),
      })
      const res = await request(app)
        .post('/api/auth/login')
        .send({ email: 'test@aerospace.com', password: 'wrong' })
      expect(res.status).toBe(401)
    })

    it('records a failed login and clears it on success', async () => {
      const { verifyPassword } = require('@aerospace/shared-utils')
      const throttle = require('../utils/authThrottle')
      verifyPassword.mockResolvedValueOnce(false).mockResolvedValueOnce(true)
      User.findOne.mockResolvedValue({
        id: 'user-uuid', email: 'test@aerospace.com', isActive: true, roleId: 'role-uuid', passwordHash: 'hash',
        role: { id: 'role-uuid', slug: 'system-admin' },
        update: jest.fn().mockResolvedValue(true),
        toJSON: function () { return { id: this.id, email: this.email } },
      })
      User.findByPk.mockResolvedValue({ id: 'user-uuid', roleId: 'role-uuid' })

      const failed = await request(app)
        .post('/api/auth/login')
        .send({ email: 'test@aerospace.com', password: 'wrong' })
      const succeeded = await request(app)
        .post('/api/auth/login')
        .send({ email: 'test@aerospace.com', password: 'password123' })

      expect(failed.status).toBe(401)
      expect(succeeded.status).toBe(200)
      expect(throttle.recordLoginFailure).toHaveBeenCalledWith('test@aerospace.com')
      expect(throttle.clearLoginFailures).toHaveBeenCalledWith('test@aerospace.com')
    })

    it('returns 429 with Retry-After when the account is locked', async () => {
      const throttle = require('../utils/authThrottle')
      const { AppError } = require('@aerospace/shared-utils')
      const locked = new AppError(429, 'Too many login attempts. Please try again later.')
      locked.retryAfterSeconds = 120
      throttle.checkLoginAllowed.mockRejectedValueOnce(locked)

      const res = await request(app)
        .post('/api/auth/login')
        .send({ email: 'test@aerospace.com', password: 'password123' })

      expect(res.status).toBe(429)
      expect(res.headers['retry-after']).toBe('120')
      expect(User.findOne).not.toHaveBeenCalled()
    })

    it('migrates a legacy bcrypt hash after a successful login', async () => {
      const { hashPassword, verifyPassword, needsPasswordRehash } = require('@aerospace/shared-utils')
      const legacyHash = bcrypt.hashSync('LegacyPassword!', 10)
      verifyPassword.mockResolvedValue(true)
      needsPasswordRehash.mockReturnValue(true)
      User.findOne.mockResolvedValue({
        id: 'user-uuid', email: 'test@aerospace.com', isActive: true, roleId: 'role-uuid', passwordHash: legacyHash,
        role: { id: 'role-uuid', slug: 'system-admin' },
        update: jest.fn().mockResolvedValue(true),
        toJSON: function () { return { id: this.id, email: this.email } },
      })
      User.findByPk.mockResolvedValue({ id: 'user-uuid', roleId: 'role-uuid' })

      const res = await request(app)
        .post('/api/auth/login')
        .send({ email: 'test@aerospace.com', password: 'LegacyPassword!' })

      expect(res.status).toBe(200)
      expect(hashPassword).toHaveBeenCalledWith('LegacyPassword!')
      expect(User.update).toHaveBeenCalledWith(
        { passwordHash: ARGON2_HASH },
        { where: { id: 'user-uuid', passwordHash: legacyHash } }
      )
      const { startExclusiveSession } = require('@aerospace/shared-utils')
      expect(startExclusiveSession).toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({ expectedPasswordHash: ARGON2_HASH })
      )
    })

    it('does not change the stored hash when bcrypt verification fails', async () => {
      const { verifyPassword, needsPasswordRehash } = require('@aerospace/shared-utils')
      const legacyHash = bcrypt.hashSync('LegacyPassword!', 10)
      verifyPassword.mockResolvedValue(false)
      needsPasswordRehash.mockReturnValue(true)
      User.findOne.mockResolvedValue({
        id: 'user-uuid', isActive: true, passwordHash: legacyHash,
        update: jest.fn(),
      })

      const res = await request(app)
        .post('/api/auth/login')
        .send({ email: 'test@aerospace.com', password: 'WrongPassword!' })

      expect(res.status).toBe(401)
      expect(User.update).not.toHaveBeenCalled()
    })

    it('does not rehash a current Argon2id hash', async () => {
      const { verifyPassword, needsPasswordRehash } = require('@aerospace/shared-utils')
      verifyPassword.mockResolvedValue(true)
      needsPasswordRehash.mockReturnValue(false)
      User.findOne.mockResolvedValue({
        id: 'user-uuid', email: 'test@aerospace.com', isActive: true, roleId: 'role-uuid', passwordHash: ARGON2_HASH,
        role: { id: 'role-uuid', slug: 'system-admin' },
        update: jest.fn().mockResolvedValue(true),
        toJSON: function () { return { id: this.id, email: this.email } },
      })
      User.findByPk.mockResolvedValue({ id: 'user-uuid', roleId: 'role-uuid' })

      const res = await request(app)
        .post('/api/auth/login')
        .send({ email: 'test@aerospace.com', password: 'CurrentPassword!' })

      expect(res.status).toBe(200)
      expect(User.update).not.toHaveBeenCalled()
    })

    it('allows login when another login wins the conditional migration update', async () => {
      const { hashPassword, verifyPassword, needsPasswordRehash } = require('@aerospace/shared-utils')
      const legacyHash = bcrypt.hashSync('LegacyPassword!', 10)
      const winningHash = '$argon2id$v=19$m=19456,t=2,p=1$c2FsdHNhbHRzYWx0c2FsdA$ZGlnZXN0MQ'
      verifyPassword.mockResolvedValue(true)
      needsPasswordRehash.mockReturnValue(true)
      hashPassword
        .mockResolvedValueOnce(winningHash)
        .mockResolvedValueOnce('$argon2id$v=19$m=19456,t=2,p=1$c2FsdHNhbHRzYWx0c2FsdA$ZGlnZXN0Mg')
      User.update
        .mockResolvedValueOnce([1])
        .mockResolvedValueOnce([0])
      User.findOne.mockResolvedValue({
        id: 'user-uuid', email: 'test@aerospace.com', isActive: true, roleId: 'role-uuid', passwordHash: legacyHash,
        role: { id: 'role-uuid', slug: 'system-admin' },
        update: jest.fn().mockResolvedValue(true),
        toJSON: function () { return { id: this.id, email: this.email } },
      })
      User.findByPk.mockResolvedValue({ id: 'user-uuid', roleId: 'role-uuid', passwordHash: winningHash })

      const [first, second] = await Promise.all([
        request(app).post('/api/auth/login').send({ email: 'test@aerospace.com', password: 'LegacyPassword!' }),
        request(app).post('/api/auth/login').send({ email: 'test@aerospace.com', password: 'LegacyPassword!' }),
      ])

      expect(first.status).toBe(200)
      expect(second.status).toBe(200)
      expect(User.update).toHaveBeenCalledTimes(2)
      expect(User.update).toHaveBeenNthCalledWith(
        1,
        { passwordHash: winningHash },
        { where: { id: 'user-uuid', passwordHash: legacyHash } }
      )
      expect(User.update).toHaveBeenNthCalledWith(
        2,
        { passwordHash: '$argon2id$v=19$m=19456,t=2,p=1$c2FsdHNhbHRzYWx0c2FsdA$ZGlnZXN0Mg' },
        { where: { id: 'user-uuid', passwordHash: legacyHash } }
      )
      expect(verifyPassword).toHaveBeenCalledWith('LegacyPassword!', winningHash)
    })

    it('rejects login when an administrator reset wins the migration race', async () => {
      const { verifyPassword, needsPasswordRehash } = require('@aerospace/shared-utils')
      const legacyHash = bcrypt.hashSync('LegacyPassword!', 10)
      verifyPassword
        .mockResolvedValueOnce(true)
        .mockResolvedValueOnce(false)
      needsPasswordRehash.mockReturnValue(true)
      User.update.mockResolvedValueOnce([0])
      User.findOne.mockResolvedValue({
        id: 'user-uuid', email: 'test@aerospace.com', isActive: true, roleId: 'role-uuid', passwordHash: legacyHash,
        role: { id: 'role-uuid', slug: 'system-admin' },
        update: jest.fn().mockResolvedValue(true),
        toJSON: function () { return { id: this.id, email: this.email } },
      })
      User.findByPk.mockResolvedValue({ id: 'user-uuid', roleId: 'role-uuid', passwordHash: ARGON2_HASH })

      const res = await request(app)
        .post('/api/auth/login')
        .send({ email: 'test@aerospace.com', password: 'LegacyPassword!' })

      expect(res.status).toBe(401)
      expect(verifyPassword).toHaveBeenNthCalledWith(1, 'LegacyPassword!', legacyHash)
      expect(verifyPassword).toHaveBeenNthCalledWith(2, 'LegacyPassword!', ARGON2_HASH)
    })

    it('fails closed when the migration update errors', async () => {
      const { verifyPassword, needsPasswordRehash } = require('@aerospace/shared-utils')
      const legacyHash = bcrypt.hashSync('LegacyPassword!', 10)
      verifyPassword.mockResolvedValue(true)
      needsPasswordRehash.mockReturnValue(true)
      User.update.mockRejectedValueOnce(new Error('database unavailable'))
      User.findOne.mockResolvedValue({
        id: 'user-uuid', email: 'test@aerospace.com', isActive: true, roleId: 'role-uuid', passwordHash: legacyHash,
        role: { id: 'role-uuid', slug: 'system-admin' },
        update: jest.fn().mockResolvedValue(true),
        toJSON: function () { return { id: this.id, email: this.email } },
      })
      const errorSpy = jest.spyOn(console, 'error').mockImplementation(() => {})

      const res = await request(app)
        .post('/api/auth/login')
        .send({ email: 'test@aerospace.com', password: 'LegacyPassword!' })

      expect(res.status).toBe(503)
      expect(errorSpy).toHaveBeenCalled()
      errorSpy.mockRestore()
    })

    it('fails closed when re-reading the latest hash errors', async () => {
      const { verifyPassword, needsPasswordRehash } = require('@aerospace/shared-utils')
      const legacyHash = bcrypt.hashSync('LegacyPassword!', 10)
      verifyPassword.mockResolvedValue(true)
      needsPasswordRehash.mockReturnValue(true)
      User.update.mockResolvedValueOnce([0])
      User.findOne.mockResolvedValue({
        id: 'user-uuid', email: 'test@aerospace.com', isActive: true, roleId: 'role-uuid', passwordHash: legacyHash,
        role: { id: 'role-uuid', slug: 'system-admin' },
        update: jest.fn().mockResolvedValue(true),
        toJSON: function () { return { id: this.id, email: this.email } },
      })
      User.findByPk.mockRejectedValueOnce(new Error('database unavailable'))
      const errorSpy = jest.spyOn(console, 'error').mockImplementation(() => {})

      const res = await request(app)
        .post('/api/auth/login')
        .send({ email: 'test@aerospace.com', password: 'LegacyPassword!' })

      expect(res.status).toBe(503)
      expect(errorSpy).toHaveBeenCalled()
      errorSpy.mockRestore()
    })
  })

  describe('forced password change', () => {
    it('withholds JWTs and returns a one-time change token after login', async () => {
      const { startExclusiveSession } = require('@aerospace/shared-utils')
      const { createPasswordChangeToken } = require('../utils/passwordChangeToken')
      User.findOne.mockResolvedValue({
        id: 'user-uuid', email: 'test@aerospace.com', isActive: true, roleId: 'role-uuid',
        passwordHash: 'hash', mustChangePassword: true,
        role: { id: 'role-uuid', slug: 'system-admin' },
        update: jest.fn().mockResolvedValue(true),
        toJSON: function () { return { id: this.id, email: this.email } },
      })
      User.findByPk.mockResolvedValue({ id: 'user-uuid', roleId: 'role-uuid' })

      const res = await request(app)
        .post('/api/auth/login')
        .send({ email: 'test@aerospace.com', password: 'password123' })

      expect(res.status).toBe(200)
      expect(res.body.data.mustChangePassword).toBe(true)
      expect(res.body.data.changeToken).toBe('change-token')
      expect(res.body.data.accessToken).toBeUndefined()
      expect(startExclusiveSession).not.toHaveBeenCalled()
      expect(createPasswordChangeToken).toHaveBeenCalled()
    })

    it('changes the password once and clears the forced-change flag', async () => {
      const { hashPassword, revokeAllUserSessions } = require('@aerospace/shared-utils')
      const { consumePasswordChangeToken } = require('../utils/passwordChangeToken')
      const models = require('../models')
      const transaction = { commit: jest.fn().mockResolvedValue(), rollback: jest.fn().mockResolvedValue() }
      models.sequelize.transaction.mockResolvedValue(transaction)
      consumePasswordChangeToken.mockResolvedValueOnce({ userId: 'user-uuid', passwordHash: 'hash' })
      revokeAllUserSessions.mockResolvedValue(['session-1'])
      User.findByPk.mockResolvedValue({
        id: 'user-uuid', isActive: true, mustChangePassword: true, passwordHash: 'hash',
      })

      const res = await request(app)
        .post('/api/auth/change-password')
        .send({ changeToken: 'change-token', newPassword: 'BrandNewPass@123' })

      expect(res.status).toBe(200)
      expect(hashPassword).toHaveBeenCalledWith('BrandNewPass@123')
      expect(User.update).toHaveBeenCalledWith(
        { passwordHash: ARGON2_HASH, mustChangePassword: false },
        { where: { id: 'user-uuid' }, transaction }
      )
      expect(transaction.commit).toHaveBeenCalled()
      expect(consumePasswordChangeToken).toHaveBeenCalledWith('change-token')
    })

    it('rejects an expired change token', async () => {
      const { consumePasswordChangeToken } = require('../utils/passwordChangeToken')
      consumePasswordChangeToken.mockResolvedValueOnce(null)

      const res = await request(app)
        .post('/api/auth/change-password')
        .send({ changeToken: 'expired-token', newPassword: 'BrandNewPass@123' })

      expect(res.status).toBe(401)
      expect(User.update).not.toHaveBeenCalled()
    })

    it('rejects the token when the password changed again before completion', async () => {
      const { consumePasswordChangeToken } = require('../utils/passwordChangeToken')
      const models = require('../models')
      const transaction = { commit: jest.fn().mockResolvedValue(), rollback: jest.fn().mockResolvedValue() }
      models.sequelize.transaction.mockResolvedValue(transaction)
      consumePasswordChangeToken.mockResolvedValueOnce({ userId: 'user-uuid', passwordHash: 'old-hash' })
      User.findByPk.mockResolvedValue({
        id: 'user-uuid', isActive: true, mustChangePassword: true, passwordHash: 'newer-hash',
      })

      const res = await request(app)
        .post('/api/auth/change-password')
        .send({ changeToken: 'stale-token', newPassword: 'BrandNewPass@123' })

      expect(res.status).toBe(401)
      expect(transaction.rollback).toHaveBeenCalled()
      expect(User.update).not.toHaveBeenCalled()
    })
  })

  describe('POST /api/auth/refresh-token', () => {
    it('issues a new access token for a valid refresh token', async () => {
      const { verifyToken, isRefreshTokenActive, touchSessionAfterRefresh } = require('@aerospace/shared-utils')
      verifyToken.mockReturnValueOnce({ id: 'user-uuid', sid: 'session-1', type: 'refresh' })
      isRefreshTokenActive.mockResolvedValueOnce(true)
      User.findByPk.mockResolvedValue({
        id: 'user-uuid', email: 'test@aerospace.com', roleId: 'role-uuid', departmentId: 'dept-uuid',
        isActive: true, role: { id: 'role-uuid', slug: 'system-admin' },
      })

      const res = await request(app)
        .post('/api/auth/refresh-token')
        .send({ refreshToken: 'valid-refresh-token' })

      expect(res.status).toBe(200)
      expect(res.body.data.accessToken).toBe('mock-access-token')
      expect(touchSessionAfterRefresh).toHaveBeenCalledWith(expect.anything(), 'session-1', 'mock-access-token')
    })

    it('rejects an access token presented as a refresh token', async () => {
      const { verifyToken } = require('@aerospace/shared-utils')
      verifyToken.mockReturnValueOnce({ id: 'user-uuid', sid: 'session-1', type: 'access' })

      const res = await request(app)
        .post('/api/auth/refresh-token')
        .send({ refreshToken: 'access-token' })

      expect(res.status).toBe(401)
    })

    it('rejects a revoked or expired session', async () => {
      const { verifyToken, isRefreshTokenActive } = require('@aerospace/shared-utils')
      verifyToken.mockReturnValueOnce({ id: 'user-uuid', sid: 'session-1', type: 'refresh' })
      isRefreshTokenActive.mockResolvedValueOnce(false)

      const res = await request(app)
        .post('/api/auth/refresh-token')
        .send({ refreshToken: 'revoked-refresh-token' })

      expect(res.status).toBe(401)
    })
  })

  describe('POST /api/auth/register', () => {
    it('should register a new user', async () => {
      User.findOne.mockResolvedValueOnce(null)
      Department.findByPk.mockResolvedValue({ id: 'dept-uuid', name: 'Engineering' })
      Role.findByPk.mockResolvedValue({ id: 'role-uuid', name: 'Engineer' })
      User.create.mockResolvedValue({
        id: 'new-user', email: 'new@aerospace.com', firstName: 'New',
        update: jest.fn().mockResolvedValue(true),
        toJSON: function () { return { id: this.id, email: this.email } },
      })
      const res = await request(app)
        .post('/api/auth/register')
        .send({ email: 'new@aerospace.com', password: 'Pass1234', firstName: 'New', lastName: 'User', departmentId: 'dept-uuid', roleId: 'role-uuid' })
      expect(res.status).toBe(201)
      expect(res.body.success).toBe(true)
      const { hashPassword } = require('@aerospace/shared-utils')
      expect(hashPassword).toHaveBeenCalledWith('Pass1234')
    })
  })

  describe('POST /api/users', () => {
    it('generates a secure temporary password and forces a change on onboarding', async () => {
      const { hashPassword } = require('@aerospace/shared-utils')
      const { generateTemporaryPassword } = require('../utils/tempPassword')
      User.findOne.mockResolvedValue(null)
      Role.findByPk.mockResolvedValue({ id: 'role-uuid', permissions: [] })
      const created = {
        id: 'new-user', email: 'new@aerospace.com', firstName: 'New', lastName: 'User',
        employeeCode: null, level: null, departmentId: 'dept-uuid', roleId: 'role-uuid',
        isActive: true, isVerified: false, dateOfBirth: null, avatarUrl: null, aboutMe: null,
        lastLoginAt: null, ipRestrictionEnabled: false, whatsappSupportVisible: false,
        mustChangePassword: true,
        createdAt: new Date(), updatedAt: new Date(),
        update: jest.fn().mockResolvedValue(true),
        toJSON: function () { return this },
      }
      User.create.mockResolvedValue(created)
      User.findByPk.mockResolvedValue(created)

      const res = await request(app)
        .post('/api/users')
        .send({ email: 'new@aerospace.com', firstName: 'New', lastName: 'User', departmentId: 'dept-uuid', roleId: 'role-uuid', plantIds: ['plant-uuid'], primaryPlantId: 'plant-uuid' })

      expect(res.status).toBe(201)
      expect(generateTemporaryPassword).toHaveBeenCalled()
      expect(hashPassword).toHaveBeenCalledWith('Generated-Temp-Pass!')
      expect(User.create).toHaveBeenCalledWith(expect.objectContaining({
        passwordHash: ARGON2_HASH,
        mustChangePassword: true,
      }))
      expect(res.body.data.temporaryPassword).toBe('Generated-Temp-Pass!')
    })
  })

  describe('PATCH /api/users/:id/reset-password', () => {
    const resetUser = {
      id: 'user-uuid', email: 'test@aerospace.com', firstName: 'Test', lastName: 'User',
      employeeCode: null, level: null, departmentId: 'dept-uuid', roleId: 'role-uuid',
      isActive: true, isVerified: true, dateOfBirth: null, avatarUrl: null, aboutMe: null,
      lastLoginAt: null, ipRestrictionEnabled: false, whatsappSupportVisible: false,
      createdAt: new Date(), updatedAt: new Date(),
      update: jest.fn().mockResolvedValue(true),
      toJSON: function () { return this },
    }

    it('atomically updates the hash and revokes all sessions', async () => {
      const { hashPassword, revokeAllUserSessions, invalidateSessionVerdicts } = require('@aerospace/shared-utils')
      const models = require('../models')
      const transaction = { commit: jest.fn().mockResolvedValue(), rollback: jest.fn().mockResolvedValue() }
      models.sequelize.transaction.mockResolvedValue(transaction)
      revokeAllUserSessions.mockResolvedValue(['session-1', 'session-2'])
      User.findByPk.mockResolvedValue(resetUser)

      const res = await request(app)
        .patch('/api/users/user-uuid/reset-password')
        .send({ password: 'NewPass@123' })

      expect(res.status).toBe(200)
      expect(hashPassword).toHaveBeenCalledWith('NewPass@123')
      expect(revokeAllUserSessions).toHaveBeenCalledWith(models.sequelize, 'user-uuid', { transaction })
      expect(User.update).toHaveBeenCalledWith(
        { passwordHash: ARGON2_HASH, mustChangePassword: true },
        { where: { id: 'user-uuid' }, transaction }
      )
      expect(transaction.commit).toHaveBeenCalled()
      expect(invalidateSessionVerdicts).toHaveBeenCalledWith(['session-1', 'session-2'])
    })

    it('returns a one-time generated temporary password when none is supplied', async () => {
      const { hashPassword } = require('@aerospace/shared-utils')
      const { generateTemporaryPassword } = require('../utils/tempPassword')
      const { revokeAllUserSessions } = require('@aerospace/shared-utils')
      revokeAllUserSessions.mockResolvedValue([])
      User.findByPk.mockResolvedValue(resetUser)

      const res = await request(app)
        .patch('/api/users/user-uuid/reset-password')
        .send({})

      expect(res.status).toBe(200)
      expect(generateTemporaryPassword).toHaveBeenCalled()
      expect(hashPassword).toHaveBeenCalledWith('Generated-Temp-Pass!')
      expect(res.body.data.temporaryPassword).toBe('Generated-Temp-Pass!')
    })

    it('rolls back both the hash update and session revocation when revocation fails', async () => {
      const { revokeAllUserSessions, invalidateSessionVerdicts } = require('@aerospace/shared-utils')
      const models = require('../models')
      const transaction = { commit: jest.fn().mockResolvedValue(), rollback: jest.fn().mockResolvedValue() }
      models.sequelize.transaction.mockResolvedValue(transaction)
      revokeAllUserSessions.mockRejectedValueOnce(new Error('database unavailable'))
      User.findByPk.mockResolvedValue(resetUser)
      const errorSpy = jest.spyOn(console, 'error').mockImplementation(() => {})

      const res = await request(app)
        .patch('/api/users/user-uuid/reset-password')
        .send({ password: 'NewPass@123' })

      expect(res.status).toBe(500)
      expect(transaction.rollback).toHaveBeenCalled()
      expect(transaction.commit).not.toHaveBeenCalled()
      expect(User.update).not.toHaveBeenCalled()
      expect(invalidateSessionVerdicts).not.toHaveBeenCalled()
      errorSpy.mockRestore()
    })

    it('does not report success when verdict cache invalidation fails', async () => {
      const { revokeAllUserSessions, invalidateSessionVerdicts } = require('@aerospace/shared-utils')
      revokeAllUserSessions.mockResolvedValue(['session-1'])
      invalidateSessionVerdicts.mockRejectedValueOnce(new Error('redis unavailable'))
      User.findByPk.mockResolvedValue(resetUser)
      const errorSpy = jest.spyOn(console, 'error').mockImplementation(() => {})

      const res = await request(app)
        .patch('/api/users/user-uuid/reset-password')
        .send({ password: 'NewPass@123' })

      expect(res.status).toBe(503)
      expect(res.body.error).toMatch(/session cache invalidation failed/i)
      errorSpy.mockRestore()
    })
  })

  describe('POST /api/auth/otp-send', () => {
    it('should send OTP', async () => {
      User.findOne.mockResolvedValue({ id: 'user-uuid', isActive: true })
      const res = await request(app)
        .post('/api/auth/otp-send')
        .send({ email: 'test@aerospace.com' })
      expect(res.status).toBe(200)
    })

    it('returns a generic success for unknown accounts', async () => {
      User.findOne.mockResolvedValue(null)
      const res = await request(app)
        .post('/api/auth/otp-send')
        .send({ email: 'missing@aerospace.com' })
      expect(res.status).toBe(200)
      expect(res.body.message).toBe('OTP sent successfully')
    })

    it('returns 429 when the OTP send limit is exceeded', async () => {
      const throttle = require('../utils/authThrottle')
      const { AppError } = require('@aerospace/shared-utils')
      const limited = new AppError(429, 'Too many OTP requests. Please try again later.')
      limited.retryAfterSeconds = 300
      throttle.consumeOtpSend.mockRejectedValueOnce(limited)

      const res = await request(app)
        .post('/api/auth/otp-send')
        .send({ email: 'test@aerospace.com' })

      expect(res.status).toBe(429)
      expect(res.headers['retry-after']).toBe('300')
      expect(User.findOne).not.toHaveBeenCalled()
    })
  })

  describe('POST /api/auth/otp-login', () => {
    it('records an invalid OTP and returns a generic error', async () => {
      const { redisGet } = require('@aerospace/shared-utils')
      const throttle = require('../utils/authThrottle')
      redisGet.mockResolvedValueOnce('282828')

      const res = await request(app)
        .post('/api/auth/otp-login')
        .send({ email: 'test@aerospace.com', otp: '000000' })

      expect(res.status).toBe(401)
      expect(res.body.error).toBe('Invalid or expired OTP')
      expect(throttle.recordOtpVerifyFailure).toHaveBeenCalledWith('test@aerospace.com')
    })

    it('should login with OTP', async () => {
      const { redisGet } = require('@aerospace/shared-utils')
      redisGet.mockImplementation((key) => Promise.resolve(String(key).startsWith('otp:') ? '282828' : null))
      User.findOne.mockResolvedValue({
        id: 'user-uuid', email: 'test@aerospace.com', isActive: true, roleId: 'role-uuid',
        update: jest.fn().mockResolvedValue(true),
        toJSON: function () { return { id: this.id, email: this.email } },
      })
      User.findByPk.mockResolvedValue({
        id: 'user-uuid', roleId: 'role-uuid',
      })
      const res = await request(app)
        .post('/api/auth/otp-login')
        .send({ email: 'test@aerospace.com', otp: '282828' })
      expect(res.status).toBe(200)
    })
  })

  describe('GET /api/auth/me', () => {
    it('should return current user profile', async () => {
      User.findByPk.mockResolvedValue({
        id: 'user-uuid', email: 'test@aerospace.com', firstName: 'Test',
        role: { id: 'role-uuid', slug: 'system-admin' },
        department: { id: 'dept-uuid', name: 'Admin' },
        toJSON: function () { return { id: this.id, email: this.email, firstName: this.firstName, role: this.role } },
      })
      const { RolePermission, UserPermission } = require('../models')
      RolePermission.findAll.mockResolvedValue([{ permission: { slug: 'SYSTEM_ADMIN' } }])
      UserPermission.findAll.mockResolvedValue([])
      const res = await request(app).get('/api/auth/me')
      expect(res.status).toBe(200)
      expect(res.body.success).toBe(true)
    })
  })

  describe('GET /api/roles', () => {
    it('should list roles', async () => {
      Role.findAll.mockResolvedValue([{ id: '1', name: 'Admin' }])
      const res = await request(app).get('/api/roles')
      expect(res.status).toBe(200)
      expect(res.body.data.length).toBe(1)
    })
  })

  describe('GET /api/departments', () => {
    it('should list departments', async () => {
      Department.findAll.mockResolvedValue([{ id: '1', name: 'Engineering' }])
      const res = await request(app).get('/api/departments')
      expect(res.status).toBe(200)
      expect(res.body.data.length).toBe(1)
    })
  })

  describe('GET /api/permissions', () => {
    it('should list permissions', async () => {
      Permission.findAll.mockResolvedValue([{ id: '1', slug: 'USERS_VIEW' }])
      const res = await request(app).get('/api/permissions')
      expect(res.status).toBe(200)
      expect(res.body.data.length).toBe(1)
    })
  })

  describe('GET /api/users', () => {
    it('should list users', async () => {
      User.findAndCountAll.mockResolvedValue({ rows: [{ id: '1', email: 'a@b.com' }], count: 1 })
      const res = await request(app).get('/api/users')
      expect(res.status).toBe(200)
      expect(res.body.success).toBe(true)
    })
  })

  describe('GET /api/admin/storage-config', () => {
    it('should list storage configs', async () => {
      StorageConfig.findAll.mockResolvedValue([
        { id: '1', provider: 'local', config: {}, isActive: true, createdBy: 'admin-uuid', toJSON: function () { return this } },
      ])
      const res = await request(app).get('/api/admin/storage-config')
      expect(res.status).toBe(200)
      expect(res.body.data.length).toBe(1)
    })
  })

  describe('POST /api/admin/storage-config', () => {
    it('should attempt to create storage config', async () => {
      StorageConfig.findOne.mockResolvedValue(null)
      StorageConfig.create.mockResolvedValue({
        id: 'new-id', provider: 'local', config: {}, isActive: true,
        toJSON: function () { return this },
      })
      const res = await request(app)
        .post('/api/admin/storage-config')
        .send({ provider: 'local', config: { uploadDir: '/tmp' }, isActive: true })
      expect(res.status).toBe(201)
    })
  })

  describe('PUT /api/auth/me', () => {
    const profileUser = {
      id: 'user-uuid',
      email: 'test@aerospace.com',
      firstName: 'Test',
      lastName: 'User',
      employeeCode: 'EMP-001',
      departmentId: 'dept-uuid',
      roleId: 'role-uuid',
      isActive: true,
      isVerified: true,
      avatarUrl: 'http://example.com/avatar.jpg',
      aboutMe: 'Some bio',
      dateOfBirth: '1990-01-01',
      lastLoginAt: new Date(),
      role: { id: 'role-uuid', slug: 'system-admin', name: 'Admin' },
      department: { id: 'dept-uuid', name: 'Admin', slug: 'admin' },
      update: jest.fn().mockResolvedValue(true),
      toJSON: function () { return this },
    }

    it('should update own profile with all fields', async () => {
      User.findByPk.mockResolvedValue(profileUser)
      const { RolePermission, UserPermission } = require('../models')
      RolePermission.findAll.mockResolvedValue([{ permission: { slug: 'SYSTEM_ADMIN' } }])
      UserPermission.findAll.mockResolvedValue([])

      const res = await request(app)
        .put('/api/auth/me')
        .send({ firstName: 'Updated', lastName: 'Name', avatarUrl: 'http://example.com/new.jpg', aboutMe: 'New bio' })

      expect(res.status).toBe(200)
      expect(res.body.success).toBe(true)
      expect(res.body.message).toBe('Profile updated')
      expect(res.body.data).toBeDefined()
    })

    it('should handle partial update with single field', async () => {
      User.findByPk.mockResolvedValue(profileUser)

      const res = await request(app)
        .put('/api/auth/me')
        .send({ avatarUrl: 'http://example.com/new-avatar.jpg' })

      expect(res.status).toBe(200)
      expect(res.body.success).toBe(true)
    })

    it('should update aboutMe field', async () => {
      User.findByPk.mockResolvedValue(profileUser)

      const res = await request(app)
        .put('/api/auth/me')
        .send({ aboutMe: 'Updated biography text' })

      expect(res.status).toBe(200)
      expect(res.body.success).toBe(true)
    })

    it('should update dateOfBirth field', async () => {
      User.findByPk.mockResolvedValue(profileUser)

      const res = await request(app)
        .put('/api/auth/me')
        .send({ dateOfBirth: '1995-06-15' })

      expect(res.status).toBe(200)
      expect(res.body.success).toBe(true)
    })
  })
})
