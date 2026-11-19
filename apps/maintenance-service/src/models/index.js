const sequelize = require('../config/database')
const { registerPlantScopeHooks } = require('@aerospace/shared-utils')
const MachineDetail = require('./MachineDetail')
const PlannedMaintenance = require('./PlannedMaintenance')
const MaintenanceDetail = require('./MaintenanceDetail')
const SparesManagement = require('./SparesManagement')

registerPlantScopeHooks(sequelize)

module.exports = {
  MachineDetail, PlannedMaintenance, MaintenanceDetail, SparesManagement, sequelize,
}
module.exports.default = sequelize
