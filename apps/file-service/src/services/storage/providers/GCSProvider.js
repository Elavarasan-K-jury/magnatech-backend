const { Storage } = require('@google-cloud/storage')

class GCSProvider {
  constructor(config) {
    this.bucket = config.bucket
    this.client = new Storage({
      projectId: config.projectId,
      credentials: {
        client_email: config.clientEmail,
        private_key: config.privateKey.replace(/\\n/g, '\n'),
      },
    })
    this.bucketRef = this.client.bucket(config.bucket)
  }

  async upload(buffer, key, mimetype) {
    const file = this.bucketRef.file(key)
    await file.save(buffer, { contentType: mimetype })
    return key
  }

  getUrl(key) {
    return `https://storage.googleapis.com/${this.bucket}/${key}`
  }

  async delete(key) {
    await this.bucketRef.file(key).delete()
  }
}

module.exports = GCSProvider
