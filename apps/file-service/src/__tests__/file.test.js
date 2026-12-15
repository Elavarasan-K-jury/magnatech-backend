const request = require('supertest')
const express = require('express')

const mockUser = { id: 'user-uuid', email: 'test@test.com', roleSlug: 'system-admin', permissions: ['SYSTEM_ADMIN'] }

jest.mock('../middleware', () => ({
  authenticate: (req, res, next) => { req.user = mockUser; next() },
  requirePermission: () => (req, res, next) => next(),
  errorHandler: (err, _req, res, _next) => {
    console.error('Unhandled error:', err)
    const status = err.statusCode || err.status || 500
    res.status(status).json({ success: false, error: err.message || 'Internal Server Error' })
  },
}))

jest.mock('../models', () => ({
  sequelize: { authenticate: jest.fn() },
  File: {
    create: jest.fn(),
    findByPk: jest.fn(),
    findAll: jest.fn(),
    findAndCountAll: jest.fn(),
  },
}))

jest.mock('../services/storage/activeConfig', () => ({
  activeConfigResource: {
    get: jest.fn().mockResolvedValue({ provider: 'local', config: { uploadDir: '/tmp/test' } }),
    startConsumer: jest.fn().mockResolvedValue(),
  },
}))

jest.mock('../services/storage/StorageService', () => {
  const mockUpload = jest.fn().mockResolvedValue({ key: 'mock-key.txt', url: '/files/mock-key.txt' })
  const mockDelete = jest.fn().mockResolvedValue()
  const mockGetUrl = jest.fn().mockReturnValue('/files/mock-key.txt')
  const mockGetProvider = jest.fn().mockResolvedValue({
    upload: mockUpload, delete: mockDelete, getUrl: mockGetUrl,
  })
  return { upload: mockUpload, delete: mockDelete, getUrl: mockGetUrl, getProvider: mockGetProvider }
})

const { File } = require('../models')

describe('File Service', () => {
  let app

  beforeAll(() => {
    app = express()
    app.use(express.json())
    app.use('/api', require('../routes'))
    app.use(require('../middleware').errorHandler)
  })

  beforeEach(() => {
    jest.clearAllMocks()
  })

  describe('GET /api/health', () => {
    it('should return health status', async () => {
      const res = await request(app).get('/api/health')
      expect(res.status).toBe(200)
      expect(res.body.status).toBe('ok')
      expect(res.body.service).toBe('file-service')
    })
  })

  describe('POST /api/files/upload', () => {
    it('should upload a file successfully', async () => {
      File.create.mockResolvedValue({
        id: 'file-uuid', originalName: 'test.txt', key: 'mock-key.txt',
        mimetype: 'text/plain', size: 100, provider: 'local', uploadedBy: 'user-uuid',
        toJSON: function () { return this },
      })

      const res = await request(app)
        .post('/api/files/upload')
        .attach('file', Buffer.from('hello'), 'test.txt')

      expect(res.status).toBe(201)
      expect(res.body.success).toBe(true)
      expect(res.body.data.originalName).toBe('test.txt')
    })

    it('should return the file size as a number', async () => {
      File.create.mockResolvedValue({
        id: 'file-uuid', originalName: 'test.pdf', key: 'mock-key.pdf',
        mimetype: 'application/pdf', size: '1397495', provider: 'local', uploadedBy: 'user-uuid',
      })

      const res = await request(app)
        .post('/api/files/upload')
        .attach('file', Buffer.from('hello'), 'test.pdf')

      expect(res.status).toBe(201)
      expect(res.body.data.size).toBe(1397495)
    })

    it('should return 400 without file', async () => {
      const res = await request(app).post('/api/files/upload')
      expect(res.status).toBe(400)
    })
  })

  describe('GET /api/files', () => {
    it('should list files with pagination', async () => {
      File.findAll.mockResolvedValue([
        { id: '1', originalName: 'a.txt', key: 'a', mimetype: 'text', size: 1, provider: 'local', uploadedBy: 'u', createdAt: new Date() },
        { id: '2', originalName: 'b.txt', key: 'b', mimetype: 'text', size: 2, provider: 'local', uploadedBy: 'u', createdAt: new Date() },
      ])

      const res = await request(app).get('/api/files')
      expect(res.status).toBe(200)
      expect(res.body.success).toBe(true)
      expect(res.body.data.length).toBe(2)
    })
  })

  describe('GET /api/files/:id', () => {
    it('should get a file by id', async () => {
      File.findByPk.mockResolvedValue({ id: 'file-uuid', originalName: 'test.txt' })
      const res = await request(app).get('/api/files/file-uuid')
      expect(res.status).toBe(200)
      expect(res.body.success).toBe(true)
    })

    it('should return 404 for non-existent file', async () => {
      File.findByPk.mockResolvedValue(null)
      const res = await request(app).get('/api/files/non-existent')
      expect(res.status).toBe(404)
    })
  })

  describe('DELETE /api/files/:id', () => {
    it('should delete a file', async () => {
      const destroy = jest.fn().mockResolvedValue()
      File.findByPk.mockResolvedValue({ id: 'file-uuid', key: 'test-key', provider: 'local', destroy })
      const res = await request(app).delete('/api/files/file-uuid')
      expect(res.status).toBe(200)
      expect(res.body.success).toBe(true)
    })

    it('should return 404 for non-existent file', async () => {
      File.findByPk.mockResolvedValue(null)
      const res = await request(app).delete('/api/files/non-existent')
      expect(res.status).toBe(404)
    })
  })
})
