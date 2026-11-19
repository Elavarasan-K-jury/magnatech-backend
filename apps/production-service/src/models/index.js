const sequelize = require('../config/database')
const { registerPlantScopeHooks } = require('@aerospace/shared-utils')
const RouteCard = require('./RouteCard')
const RouteCardLine = require('./RouteCardLine')
const MachineSchedule = require('./MachineSchedule')
const LogEntry = require('./LogEntry')
const FixtureDetail = require('./FixtureDetail')
const Batch = require('./Batch')
const Tool = require('./Tool')

registerPlantScopeHooks(sequelize)

module.exports = {
  RouteCard, RouteCardLine, MachineSchedule, LogEntry, FixtureDetail, Batch, Tool, sequelize,
}
module.exports.default = sequelize
