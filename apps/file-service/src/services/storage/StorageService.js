const S3Provider = require('./providers/S3Provider')
const GCSProvider = require('./providers/GCSProvider')
const R2Provider = require('./providers/R2Provider')
const LocalProvider = require('./providers/LocalProvider')
const { activeConfigResource } = require('./activeConfig')

const PROVIDER_MAP = {
  local: LocalProvider,
  s3: S3Provider,
  gcs: GCSProvider,
  r2: R2Provider,
}

let currentProvider = null

function buildProvider(record) {
  if (!record) return null
  const ProviderClass = PROVIDER_MAP[record.provider]
  if (!ProviderClass) throw new Error(`Unknown storage provider: ${record.provider}`)
  return new ProviderClass(record.config)
}

class StorageService {
  async getProvider() {
    const record = await activeConfigResource.get()
    if (!record) return null

    if (!currentProvider || currentProvider.constructor.name.replace('Provider', '').toLowerCase() !== record.provider) {
      currentProvider = buildProvider(record)
    }
    return currentProvider
  }

  async upload(buffer, key, mimetype) {
    const provider = await this.getProvider()
    if (!provider) throw new Error('No active storage configuration')
    return provider.upload(buffer, key, mimetype)
  }

  getUrl(key) {
    if (!currentProvider) throw new Error('No active storage configuration')
    return currentProvider.getUrl(key)
  }

  async delete(key) {
    const provider = await this.getProvider()
    if (!provider) throw new Error('No active storage configuration')
    return provider.delete(key)
  }
}

module.exports = new StorageService()