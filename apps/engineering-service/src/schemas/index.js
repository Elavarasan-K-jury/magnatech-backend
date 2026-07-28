const { registry } = require('./registry')
const engineeringSchemas = require('./engineering.schema')

module.exports = { registry, ...engineeringSchemas }
