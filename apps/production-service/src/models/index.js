const sequelize = require('../config/database')
const RouteCard = require('./RouteCard')
const RouteCardLine = require('./RouteCardLine')
const MachineSchedule = require('./MachineSchedule')
const LogEntry = require('./LogEntry')
const FixtureDetail = require('./FixtureDetail')
const Batch = require('./Batch')

module.exports = {
  RouteCard, RouteCardLine, MachineSchedule, LogEntry, FixtureDetail, Batch, sequelize,
}
module.exports.default = sequelize
