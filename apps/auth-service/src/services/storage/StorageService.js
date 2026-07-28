const S3Provider = require('./providers/S3Provider')
const GCSProvider = require('./providers/GCSProvider')
const R2Provider = require('./providers/R2Provider')
const { StorageConfig } = require('../../models')

const PROVIDER_MAP = {
  s3: S3Provider,
  gcs: GCSProvider,
  r2: R2Provider,
}

let cachedInstance = null
let cachedConfigHash = null

function configHash(config) {
  return `${config.provider}:${JSON.stringify(config.config)}`
}

class StorageService {
  async getProvider() {
    const record = await StorageConfig.findOne({ where: { isActive: true }, order: [['createdAt', 'DESC']] })
    if (!record) return null

    const hash = configHash(record)
    if (cachedInstance && cachedConfigHash === hash) {
      return cachedInstance
    }

    const ProviderClass = PROVIDER_MAP[record.provider]
    if (!ProviderClass) {
      throw new Error(`Unknown storage provider: ${record.provider}`)
    }

    cachedInstance = new ProviderClass(record.config)
    cachedConfigHash = hash
    return cachedInstance
  }

  invalidateCache() {
    cachedInstance = null
    cachedConfigHash = null
  }

  async upload(buffer, key, mimetype) {
    const provider = await this.getProvider()
    if (!provider) throw new Error('No active storage configuration')
    return provider.upload(buffer, key, mimetype)
  }

  getUrl(key) {
    if (!cachedInstance) throw new Error('No active storage configuration')
    return cachedInstance.getUrl(key)
  }

  async delete(key) {
    const provider = await this.getProvider()
    if (!provider) throw new Error('No active storage configuration')
    return provider.delete(key)
  }
}

module.exports = new StorageService()
