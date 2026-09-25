const { Router } = require('express')
const { authenticate, requirePermission } = require('../middleware')
const healthRoutes = require('./health.routes')
const qualityPlanRoutes = require('./quality-plan.routes')
const incomingInspectionRoutes = require('./incoming-inspection.routes')
const inprocessInspectionRoutes = require('./inprocess-inspection.routes')
const finalInspectionRoutes = require('./final-inspection.routes')
const faiReportRoutes = require('./fai-report.routes')
const dimensionReportRoutes = require('./dimension-report.routes')
const instrumentRoutes = require('./instrument.routes')
const calibrationPlanRoutes = require('./calibration-plan.routes')
const nonConformanceRoutes = require('./non-conformance.routes')
const customerComplaintRoutes = require('./customer-complaint.routes')
const eightDReportRoutes = require('./eight-d-report.routes')
const fgCreditRoutes = require('./fg-credit.routes')
const traceabilityRoutes = require('./traceability.routes')
const { qualityController } = require('../controllers')
const { QualityPlan, QualityPlanLine, NonConformanceReport, CAPARecord, CustomerComplaint, PreventiveAction, EightDReport, EightDTeamMember, EightDIcaAction, EightDWhyRow, EightDCorrectiveAction, EightDSimilarProcess, FAIReport, FAIIndexPart, FAIMaterialProcess, FAILine, Instrument, CalibrationPlan: CalibrationPlanModel, DimensionReport: DimensionReportModel, DimensionLine, IncomingInspection, InprocessInspection, FinalInspection, InspectionReading } = require('../models')

const router = Router()
router.use('/health', healthRoutes)
router.use('/quality-plans', qualityPlanRoutes)
router.use('/incoming-inspections', incomingInspectionRoutes)
router.use('/inprocess-inspections', inprocessInspectionRoutes)
router.use('/final-inspections', finalInspectionRoutes)
router.use('/fai-reports', faiReportRoutes)
router.use('/dimension-reports', dimensionReportRoutes)
router.use('/instruments', instrumentRoutes)
router.use('/calibration-plans', calibrationPlanRoutes)
router.use('/non-conformance', nonConformanceRoutes)
router.use('/customer-complaint', customerComplaintRoutes)
router.use('/8d-reports', eightDReportRoutes)
router.use('/fg-credits', fgCreditRoutes)
router.use('/traceability', traceabilityRoutes)
router.get('/stats', authenticate, requirePermission('ALL_ACCESS'), qualityController.getStats)

const depMap = {
  qualityplan: [
    { model: 'QualityPlanLine', desc: 'Quality Plan Lines', check: async (id) => QualityPlanLine.count({ where: { qualityPlanId: id }, paranoid: false }) },
  ],
  nonconformancereport: [
    { model: 'CAPARecord', desc: 'CAPA Records', check: async (id) => CAPARecord.count({ where: { ncrId: id }, paranoid: false }) },
    { model: 'CustomerComplaint', desc: 'Customer Complaints', check: async (id) => CustomerComplaint.count({ where: { ncrId: id }, paranoid: false }) },
    { model: 'PreventiveAction', desc: 'Preventive Actions', check: async (id) => PreventiveAction.count({ where: { ncrId: id }, paranoid: false }) },
  ],
  customercomplaint: [
    { model: 'PreventiveAction', desc: 'Preventive Actions', check: async (id) => PreventiveAction.count({ where: { complaintId: id }, paranoid: false }) },
  ],
  eightdreport: [
    { model: 'EightDTeamMember', desc: 'Team Members', check: async (id) => EightDTeamMember.count({ where: { reportId: id }, paranoid: false }) },
    { model: 'EightDIcaAction', desc: 'ICA Actions', check: async (id) => EightDIcaAction.count({ where: { reportId: id }, paranoid: false }) },
    { model: 'EightDWhyRow', desc: 'Why Analysis Rows', check: async (id) => EightDWhyRow.count({ where: { reportId: id }, paranoid: false }) },
    { model: 'EightDCorrectiveAction', desc: 'Corrective Actions', check: async (id) => EightDCorrectiveAction.count({ where: { reportId: id }, paranoid: false }) },
    { model: 'EightDSimilarProcess', desc: 'Similar Process Reviews', check: async (id) => EightDSimilarProcess.count({ where: { reportId: id }, paranoid: false }) },
  ],
  faireport: [
    { model: 'FAIIndexPart', desc: 'FAI Index Parts', check: async (id) => FAIIndexPart.count({ where: { faiReportId: id }, paranoid: false }) },
    { model: 'FAIMaterialProcess', desc: 'FAI Material Processes', check: async (id) => FAIMaterialProcess.count({ where: { faiReportId: id }, paranoid: false }) },
    { model: 'FAILine', desc: 'FAI Lines', check: async (id) => FAILine.count({ where: { faiReportId: id }, paranoid: false }) },
  ],
  instrument: [
    { model: 'CalibrationPlan', desc: 'Calibration Plans', check: async (id) => CalibrationPlanModel.count({ where: { instrumentId: id }, paranoid: false }) },
  ],
  dimensionreport: [
    { model: 'DimensionLine', desc: 'Dimension Lines', check: async (id) => DimensionLine.count({ where: { dimensionReportId: id }, paranoid: false }) },
  ],
}

router.get('/check-dependencies/:model/:id', authenticate, async (req, res) => {
  try {
    const { model, id } = req.params
    const checks = depMap[model.toLowerCase()]
    if (!checks) return res.json({ success: true, data: { dependencies: [] } })
    const results = await Promise.all(checks.map(async (d) => ({ model: d.model, description: d.desc, count: await d.check(id) })))
    res.json({ success: true, data: { dependencies: results } })
  } catch (err) {
    res.status(500).json({ success: false, message: err.message })
  }
})

module.exports = router
