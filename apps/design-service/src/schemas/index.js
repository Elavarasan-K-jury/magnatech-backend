const { registry } = require('./registry')
const designSchemas = require('./design.schema')

module.exports = { registry, ...designSchemas }
