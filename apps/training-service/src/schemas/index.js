const { registry } = require('./registry')
const trainingSchemas = require('./training.schema')

module.exports = { registry, ...trainingSchemas }
