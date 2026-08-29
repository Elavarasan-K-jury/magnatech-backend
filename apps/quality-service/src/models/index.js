const sequelize = require('../config/database')
const QualityPlan = require('./QualityPlan')
const QualityPlanLine = require('./QualityPlanLine')
const IncomingInspection = require('./IncomingInspection')
const InprocessInspection = require('./InprocessInspection')
const FinalInspection = require('./FinalInspection')
const InspectionReading = require('./InspectionReading')
const FAIReport = require('./FAIReport')
const FAILine = require('./FAILine')
const DimensionReport = require('./DimensionReport')
const DimensionLine = require('./DimensionLine')
const Instrument = require('./Instrument')
const CalibrationPlan = require('./CalibrationPlan')
const CalibrationHistory = require('./CalibrationHistory')
const NonConformanceReport = require('./NonConformanceReport')
const CAPARecord = require('./CAPARecord')
const CustomerComplaint = require('./CustomerComplaint')

module.exports = {
  QualityPlan, QualityPlanLine, IncomingInspection, InprocessInspection, FinalInspection,
  FAIReport, FAILine, DimensionReport, DimensionLine, Instrument, CalibrationPlan, CalibrationHistory,
  InspectionReading,
  NonConformanceReport, CAPARecord, CustomerComplaint,
  sequelize,
}
module.exports.default = sequelize

QualityPlan.hasMany(QualityPlanLine, { foreignKey: 'qualityPlanId', as: 'lines' })
QualityPlanLine.belongsTo(QualityPlan, { foreignKey: 'qualityPlanId', as: 'plan' })
IncomingInspection.hasMany(InspectionReading, { foreignKey: 'inspectionNo', sourceKey: 'inspectionNo', as: 'readings', constraints: false })
InspectionReading.belongsTo(IncomingInspection, { foreignKey: 'inspectionNo', targetKey: 'inspectionNo', as: 'incoming', constraints: false })
InprocessInspection.hasMany(InspectionReading, { foreignKey: 'inspectionNo', sourceKey: 'inspectionNo', as: 'readings', constraints: false })
InspectionReading.belongsTo(InprocessInspection, { foreignKey: 'inspectionNo', targetKey: 'inspectionNo', as: 'inprocess', constraints: false })
FinalInspection.hasMany(InspectionReading, { foreignKey: 'inspectionNo', sourceKey: 'inspectionNo', as: 'readings', constraints: false })
InspectionReading.belongsTo(FinalInspection, { foreignKey: 'inspectionNo', targetKey: 'inspectionNo', as: 'final', constraints: false })

NonConformanceReport.hasMany(CAPARecord, { foreignKey: 'ncrId', as: 'capaRecords' })
CAPARecord.belongsTo(NonConformanceReport, { foreignKey: 'ncrId', as: 'ncr' })
NonConformanceReport.hasMany(CustomerComplaint, { foreignKey: 'ncrId', as: 'complaints' })
CustomerComplaint.belongsTo(NonConformanceReport, { foreignKey: 'ncrId', as: 'ncr' })
