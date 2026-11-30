const sequelize = require('../config/database')
const { registerPlantScopeHooks } = require('@aerospace/shared-utils')
const DesignInputReport = require('./DesignInputReport')
const DesignPlanReview = require('./DesignPlanReview')
const DesignOutputDocument = require('./DesignOutputDocument')

registerPlantScopeHooks(sequelize)

module.exports = {
  DesignInputReport, DesignPlanReview, DesignOutputDocument, sequelize,
}
module.exports.default = sequelize
