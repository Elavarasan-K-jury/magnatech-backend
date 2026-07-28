const { S3Client, PutObjectCommand, GetObjectCommand, DeleteObjectCommand } = require('@aws-sdk/client-s3')

class S3Provider {
  constructor(config) {
    this.region = config.region
    this.bucket = config.bucket
    this.client = new S3Client({
      region: this.region,
      credentials: {
        accessKeyId: config.accessKeyId,
        secretAccessKey: config.secretAccessKey,
      },
    })
  }

  async upload(buffer, key, mimetype) {
    await this.client.send(
      new PutObjectCommand({
        Bucket: this.bucket,
        Key: key,
        Body: buffer,
        ContentType: mimetype,
      })
    )
    return key
  }

  getUrl(key) {
    return `https://${this.bucket}.s3.${this.region}.amazonaws.com/${key}`
  }

  async delete(key) {
    await this.client.send(
      new DeleteObjectCommand({ Bucket: this.bucket, Key: key })
    )
  }
}

module.exports = S3Provider
