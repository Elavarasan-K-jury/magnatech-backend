const { registry } = require('./registry')
const salesSchemas = require('./sales.schema')

module.exports = { registry, ...salesSchemas }
