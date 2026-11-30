const { registry } = require('./registry')
const materialSchemas = require('./material.schema')
const outsourcingSchemas = require('./outsourcing.schema')

module.exports = { registry, ...materialSchemas, ...outsourcingSchemas }
