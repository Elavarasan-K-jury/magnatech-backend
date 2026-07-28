const { registry } = require('./registry')
const productionSchemas = require('./production.schema')

module.exports = { registry, ...productionSchemas }
