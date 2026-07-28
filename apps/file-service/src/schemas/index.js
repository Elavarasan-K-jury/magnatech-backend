const healthSchemas = require('./health.schema')
const fileSchemas = require('./file.schema')
const storageSchemas = require('./storage.schema')

module.exports = {
  ...healthSchemas,
  ...fileSchemas,
  ...storageSchemas,
}
