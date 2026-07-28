const { registry } = require('./registry')
const materialSchemas = require('./material.schema')

module.exports = { registry, ...materialSchemas }
