const { sendSuccess, sendError } = require('@aerospace/shared-utils')
const { StorageConfig } = require('../models')
const storageService = require('../services/storage/StorageService')
const { emitEvent, TOPICS } = require('../utils/kafka')

function maskConfig(cfg) {
  const masked = { ...cfg }
  if (masked.config) {
    if (masked.config.secretAccessKey) masked.config.secretAccessKey = '********'
    if (masked.config.privateKey) masked.config.privateKey = '********'
  }
  return masked
}

async function publishStorageConfigEvent() {
  try {
    const active = await StorageConfig.findOne({ where: { isActive: true }, order: [['createdAt', 'DESC']] })
    await emitEvent(TOPICS.STORAGE_CONFIG_UPDATED, active ? active.toJSON() : null)
  } catch (err) {
    console.error('Failed to publish storage-config-updated event:', err.message)
  }
}

class AdminController {
  async getStorageConfigs(req, res, next) {
    try {
      const configs = await StorageConfig.findAll({ order: [['createdAt', 'DESC']] })
      sendSuccess(res, configs.map((c) => maskConfig(c.toJSON())))
    } catch (error) { next(error) }
  }

  async createStorageConfig(req, res, next) {
    try {
      const { provider, config, isActive } = req.body

      const validProviders = ['local', 's3', 'gcs', 'r2']
      if (!validProviders.includes(provider)) {
        return sendError(res, `Provider must be one of: ${validProviders.join(', ')}`, 400)
      }

      try {
        const ProviderClass = require(`../services/storage/providers/${provider.charAt(0).toUpperCase() + provider.slice(1)}Provider`)
        const instance = new ProviderClass(config)
        await instance.upload(Buffer.from('test'), `_healthcheck_${Date.now()}`, 'text/plain')
        await instance.delete(`_healthcheck_${Date.now()}`)
      } catch (testErr) {
        return sendError(res, `Connection failed: ${testErr.message || testErr.code || 'Unknown error'}`, 400)
      }

      if (isActive) {
        await StorageConfig.update({ isActive: false }, { where: { isActive: true } })
      }

      const record = await StorageConfig.create({ provider, config, isActive: !!isActive, createdBy: req.user.id })
      storageService.invalidateCache()
      await publishStorageConfigEvent()

      sendSuccess(res, maskConfig(record.toJSON()), 'Storage configuration created', 201)
    } catch (error) {
      if (error.message?.includes('Cannot find module')) {
        return sendError(res, 'Invalid provider', 400)
      }
      next(error)
    }
  }

  async toggleStorageConfig(req, res, next) {
    try {
      const { id } = req.params
      const record = await StorageConfig.findByPk(id)
      if (!record) return sendError(res, 'Configuration not found', 404)

      const activating = !record.isActive
      if (activating) {
        await StorageConfig.update({ isActive: false }, { where: { isActive: true } })
      }
      record.isActive = activating
      await record.save()
      storageService.invalidateCache()
      await publishStorageConfigEvent()

      sendSuccess(res, maskConfig(record.toJSON()), activating ? 'Activated' : 'Deactivated')
    } catch (error) { next(error) }
  }

  async deleteStorageConfig(req, res, next) {
    try {
      const { id } = req.params
      const record = await StorageConfig.findByPk(id)
      if (!record) return sendError(res, 'Configuration not found', 404)
      await record.destroy()
      storageService.invalidateCache()
      await publishStorageConfigEvent()

      sendSuccess(res, null, 'Configuration deleted')
    } catch (error) { next(error) }
  }

  async testStorageConfig(req, res, next) {
    try {
      const { provider, config } = req.body

      const ProviderClass = require(`../services/storage/providers/${provider.charAt(0).toUpperCase() + provider.slice(1)}Provider`)
      const instance = new ProviderClass(config)
      await instance.upload(Buffer.from('test'), `_healthcheck_${Date.now()}`, 'text/plain')
      await instance.delete(`_healthcheck_${Date.now()}`)
      sendSuccess(res, null, 'Connection successful')
    } catch (error) {
      if (error.message?.includes('Cannot find module')) {
        return sendError(res, 'Invalid provider', 400)
      }
      sendError(res, `Connection failed: ${error.message}`, 400)
    }
  }
}

module.exports = { AdminController, adminController: new AdminController() }
