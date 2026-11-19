const sequelize = require('../config/database')
const { registerPlantScopeHooks } = require('@aerospace/shared-utils')
const QualityPlan = require('./QualityPlan')
const QualityPlanLine = require('./QualityPlanLine')
const IncomingInspection = require('./IncomingInspection')
const InprocessInspection = require('./InprocessInspection')
const FinalInspection = require('./FinalInspection')
const InspectionReading = require('./InspectionReading')
const FAIReport = require('./FAIReport')
const FAILine = require('./FAILine')
const FAIIndexPart = require('./FAIIndexPart')
const FAIMaterialProcess = require('./FAIMaterialProcess')
const DimensionReport = require('./DimensionReport')
const DimensionLine = require('./DimensionLine')
const Instrument = require('./Instrument')
const CalibrationPlan = require('./CalibrationPlan')
const CalibrationHistory = require('./CalibrationHistory')
const NonConformanceReport = require('./NonConformanceReport')
const CAPARecord = require('./CAPARecord')
const CustomerComplaint = require('./CustomerComplaint')
const PreventiveAction = require('./PreventiveAction')
const EightDReport = require('./EightDReport')
const EightDTeamMember = require('./EightDTeamMember')
const EightDIcaAction = require('./EightDIcaAction')
const EightDWhyRow = require('./EightDWhyRow')
const EightDCorrectiveAction = require('./EightDCorrectiveAction')
const EightDSimilarProcess = require('./EightDSimilarProcess')
const FGCredit = require('./FGCredit')

registerPlantScopeHooks(sequelize)

module.exports = {
  QualityPlan, QualityPlanLine, IncomingInspection, InprocessInspection, FinalInspection,
  FAIReport, FAILine, FAIIndexPart, FAIMaterialProcess, DimensionReport, DimensionLine, Instrument, CalibrationPlan, CalibrationHistory,
  InspectionReading,
  NonConformanceReport, CAPARecord, CustomerComplaint, PreventiveAction,
  EightDReport, EightDTeamMember, EightDIcaAction, EightDWhyRow, EightDCorrectiveAction, EightDSimilarProcess,
  FGCredit,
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

NonConformanceReport.hasMany(PreventiveAction, { foreignKey: 'ncrId', as: 'preventiveActions' })
PreventiveAction.belongsTo(NonConformanceReport, { foreignKey: 'ncrId', as: 'ncr' })

CustomerComplaint.hasMany(PreventiveAction, { foreignKey: 'complaintId', as: 'preventiveActions' })
PreventiveAction.belongsTo(CustomerComplaint, { foreignKey: 'complaintId', as: 'complaint' })

EightDReport.hasMany(EightDTeamMember, { foreignKey: 'reportId', as: 'teamMembers' })
EightDTeamMember.belongsTo(EightDReport, { foreignKey: 'reportId', as: 'report' })

EightDReport.hasMany(EightDIcaAction, { foreignKey: 'reportId', as: 'icaActions' })
EightDIcaAction.belongsTo(EightDReport, { foreignKey: 'reportId', as: 'report' })

EightDReport.hasMany(EightDWhyRow, { foreignKey: 'reportId', as: 'whyRows' })
EightDWhyRow.belongsTo(EightDReport, { foreignKey: 'reportId', as: 'report' })

EightDReport.hasMany(EightDCorrectiveAction, { foreignKey: 'reportId', as: 'correctiveActions' })
EightDCorrectiveAction.belongsTo(EightDReport, { foreignKey: 'reportId', as: 'report' })

EightDReport.hasMany(EightDSimilarProcess, { foreignKey: 'reportId', as: 'similarProcesses' })
EightDSimilarProcess.belongsTo(EightDReport, { foreignKey: 'reportId', as: 'report' })

FAIReport.hasMany(FAIIndexPart, { foreignKey: 'faiReportId', as: 'indexParts' })
FAIIndexPart.belongsTo(FAIReport, { foreignKey: 'faiReportId', as: 'report' })

FAIReport.hasMany(FAIMaterialProcess, { foreignKey: 'faiReportId', as: 'materialProcesses' })
FAIMaterialProcess.belongsTo(FAIReport, { foreignKey: 'faiReportId', as: 'report' })

FAIReport.hasMany(FAILine, { foreignKey: 'faiReportId', as: 'characteristics' })
FAILine.belongsTo(FAIReport, { foreignKey: 'faiReportId', as: 'report' })
