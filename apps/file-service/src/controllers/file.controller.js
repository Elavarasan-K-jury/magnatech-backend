const { sendSuccess, sendError } = require('@aerospace/shared-utils')
const { File } = require('../models')
const storageService = require('../services/storage/StorageService')
const { v4: uuidv4 } = require('uuid')
const path = require('path')

class FileController {
  async upload(req, res, next) {
    try {
      if (!req.file) {
        return sendError(res, 'No file provided', 400)
      }

      const ext = path.extname(req.file.originalname)
      const key = `${uuidv4()}${ext}`

      const provider = await storageService.getProvider()
      if (!provider) {
        return sendError(res, 'No active storage configuration', 500)
      }

      await storageService.upload(req.file.buffer, key, req.file.mimetype)

      const record = await File.create({
        originalName: req.file.originalname,
        key,
        mimetype: req.file.mimetype,
        size: req.file.size,
        provider: provider.constructor.name.replace('Provider', '').toLowerCase(),
        uploadedBy: req.user?.id || null,
      })

      sendSuccess(res, {
        id: record.id,
        originalName: record.originalName,
        key: record.key,
        mimetype: record.mimetype,
        size: Number(record.size),
        url: storageService.getUrl(key),
      }, 'File uploaded', 201)
    } catch (error) { next(error) }
  }

  async getFile(req, res, next) {
    try {
      const record = await File.findByPk(req.params.id)
      if (!record) return sendError(res, 'File not found', 404)

      await storageService.getProvider()

      sendSuccess(res, {
        id: record.id,
        originalName: record.originalName,
        key: record.key,
        mimetype: record.mimetype,
        size: Number(record.size),
        provider: record.provider,
        url: storageService.getUrl(record.key),
        createdAt: record.createdAt,
      })
    } catch (error) { next(error) }
  }

  async listFiles(req, res, next) {
    try {
      const records = await File.findAll({
        order: [['createdAt', 'DESC']],
        limit: Math.min(parseInt(req.query.limit || '50', 10), 200),
        offset: parseInt(req.query.offset || '0', 10),
      })

      if (records.length) await storageService.getProvider()

      const data = records.map((r) => ({
        id: r.id,
        originalName: r.originalName,
        key: r.key,
        mimetype: r.mimetype,
        size: Number(r.size),
        provider: r.provider,
        url: storageService.getUrl(r.key),
        createdAt: r.createdAt,
      }))

      sendSuccess(res, data)
    } catch (error) { next(error) }
  }

  async deleteFile(req, res, next) {
    try {
      const record = await File.findByPk(req.params.id)
      if (!record) return sendError(res, 'File not found', 404)

      await storageService.delete(record.key)
      await record.destroy()

      sendSuccess(res, null, 'File deleted')
    } catch (error) { next(error) }
  }
}

module.exports = { FileController, fileController: new FileController() }
