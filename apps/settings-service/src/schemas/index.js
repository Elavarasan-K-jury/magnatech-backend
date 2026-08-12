const { registry } = require('./registry')
const settingsSchemas = require('./settings.schema')

module.exports = { registry, ...settingsSchemas }