'use strict'

const fs = require('fs')
const path = require('path')
const { sendSuccess, AppError } = require('@aerospace/shared-utils')
const backupService = require('../services/backup.service')

class BackupController {
  async getConfig(_req, res, next) {
    try {
      const cfg = await backupService.getConfig()
      sendSuccess(res, { ...backupService.serializeConfig(cfg), retainCount: backupService.RETAIN_COUNT }, 'Backup configuration fetched')
    } catch (e) { next(e) }
  }

  async updateConfig(req, res, next) {
    try {
      const cfg = await backupService.updateConfig(req.body || {}, req.user?.id)
      sendSuccess(res, backupService.serializeConfig(cfg), 'Backup configuration updated')
    } catch (e) { next(e) }
  }

  async list(_req, res, next) {
    try {
      const rows = await backupService.listBackups()
      sendSuccess(res, rows.map(backupService.serialize), 'Backups fetched')
    } catch (e) { next(e) }
  }

  async create(req, res, next) {
    try {
      const row = await backupService.createBackup('manual', req.user?.id || null)
      sendSuccess(res, backupService.serialize(row), 'Backup created', 201)
    } catch (e) { next(e) }
  }

  async download(req, res, next) {
    try {
      const { Backup } = require('../models')
      const row = await Backup.findByPk(req.params.id)
      if (!row) throw new AppError(404, 'Backup not found')
      if (row.status !== 'completed' || !fs.existsSync(row.filePath)) {
        throw new AppError(404, 'Backup file is not available')
      }
      res.setHeader('Content-Type', 'application/gzip')
      res.setHeader('Content-Disposition', `attachment; filename="${path.basename(row.filePath)}"`)
      fs.createReadStream(row.filePath).pipe(res)
    } catch (e) { next(e) }
  }

  async remove(req, res, next) {
    try {
      const { Backup } = require('../models')
      const row = await Backup.findByPk(req.params.id)
      if (!row) throw new AppError(404, 'Backup not found')
      try { fs.rmSync(row.filePath, { force: true }) } catch { /* ignore */ }
      await row.update({ status: 'deleted' })
      sendSuccess(res, backupService.serialize(row), 'Backup deleted')
    } catch (e) { next(e) }
  }
}

module.exports = new BackupController()
