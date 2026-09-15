const path = require('path')
const fs = require('fs').promises
const { existsSync, mkdirSync } = require('fs')

const GATEWAY_URL = process.env.GATEWAY_URL || 'http://localhost:4000'

class LocalProvider {
  constructor(config) {
    const serviceRoot = path.resolve(__dirname, '../../../../')
    this.basePath = config.basePath
      ? path.resolve(serviceRoot, config.basePath)
      : path.join(serviceRoot, 'uploads')
    this.baseUrl = config.baseUrl || '/uploads'
    if (!existsSync(this.basePath)) {
      mkdirSync(this.basePath, { recursive: true })
    }
  }

  async upload(buffer, key, mimetype) {
    const dir = path.dirname(path.join(this.basePath, key))
    if (!existsSync(dir)) {
      mkdirSync(dir, { recursive: true })
    }
    await fs.writeFile(path.join(this.basePath, key), buffer)
    return key
  }

  getUrl(key) {
    return `${GATEWAY_URL}/api/v1/uploads/${key}`
  }

  async delete(key) {
    const fullPath = path.join(this.basePath, key)
    try {
      await fs.unlink(fullPath)
    } catch {
    }
  }
}

module.exports = LocalProvider
