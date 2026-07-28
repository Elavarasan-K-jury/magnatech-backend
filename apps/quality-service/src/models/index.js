const sequelize = require('../config/database')
const QualityPlan = require('./QualityPlan')
const IncomingInspection = require('./IncomingInspection')
const InprocessInspection = require('./InprocessInspection')
const FinalInspection = require('./FinalInspection')
const FAIReport = require('./FAIReport')
const FAILine = require('./FAILine')
const DimensionReport = require('./DimensionReport')
const DimensionLine = require('./DimensionLine')
const Instrument = require('./Instrument')
const CalibrationPlan = require('./CalibrationPlan')

module.exports = {
  QualityPlan, IncomingInspection, InprocessInspection, FinalInspection,
  FAIReport, FAILine, DimensionReport, DimensionLine, Instrument, CalibrationPlan,
  sequelize,
}
module.exports.default = sequelize
