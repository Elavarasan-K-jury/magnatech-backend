const sequelize = require('../config/database')
const MachineDetail = require('./MachineDetail')
const PlannedMaintenance = require('./PlannedMaintenance')
const MaintenanceDetail = require('./MaintenanceDetail')
const SparesManagement = require('./SparesManagement')

module.exports = {
  MachineDetail, PlannedMaintenance, MaintenanceDetail, SparesManagement, sequelize,
}
module.exports.default = sequelize
