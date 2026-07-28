const { registry } = require('./registry')
const maintenanceSchemas = require('./maintenance.schema')

module.exports = { registry, ...maintenanceSchemas }
