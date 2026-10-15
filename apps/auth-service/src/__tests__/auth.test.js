const request = require('supertest')
const express = require('express')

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
    res.status(status).json({ success: false, error: err.message || 'Internal Server Error' })
  },
}))

jest.mock('../models', () => ({
  sequelize: { authenticate: jest.fn() },
  User: {
    create: jest.fn(), findByPk: jest.fn(), findOne: jest.fn(),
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
  hashPassword: jest.fn().mockResolvedValue('$2a$10$hashed'),
  verifyPassword: jest.fn().mockResolvedValue(true),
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
  })

  describe('POST /api/auth/otp-login', () => {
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
