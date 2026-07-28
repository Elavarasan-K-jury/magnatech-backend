const { registry } = require('./registry')
const qualitySchemas = require('./quality.schema')

module.exports = { registry, ...qualitySchemas }
