const { qualityService } = require('../services')
const { sendSuccess } = require('@aerospace/shared-utils')

function meta(req) {
  return { ip: req.ip, userAgent: req.headers['user-agent'], userId: req.user?.id, email: req.user?.email }
}

class QualityController {

  /* ─────────── QUALITY PLAN ─────────── */

  async getNextPlanId(req, res, next) {
    try { const planId = await qualityService.nextPlanId(); sendSuccess(res, { planId }, 'Next plan ID generated') }
    catch (e) { next(e) }
  }
  async findAllQualityPlans(req, res, next) {
try { const result = await qualityService.findAllQualityPlans(req.query); sendSuccess(res, result.data, 'Quality plans fetched') }
    catch (e) { next(e) }
  }
  async createQualityPlan(req, res, next) {
    try { const result = await qualityService.createQualityPlan(req.body, meta(req)); sendSuccess(res, result, 'Quality plan created', 201) }
    catch (e) { next(e) }
  }
  async findQualityPlanById(req, res, next) {
    try { const result = await qualityService.findQualityPlanById(req.params.id); sendSuccess(res, result, 'Quality plan fetched') }
    catch (e) { next(e) }
  }
  async updateQualityPlan(req, res, next) {
    try { const result = await qualityService.updateQualityPlan(req.params.id, req.body, meta(req)); sendSuccess(res, result, 'Quality plan updated') }
    catch (e) { next(e) }
  }
  async deleteQualityPlan(req, res, next) {
    try { await qualityService.deleteQualityPlan(req.params.id, meta(req)); sendSuccess(res, null, 'Quality plan deleted') }
    catch (e) { next(e) }
  }

  /* ─────────── INCOMING INSPECTION ─────────── */

  async findAllIncomingInspections(req, res, next) {
    try { const result = await qualityService.findAllIncomingInspections(req.query); sendSuccess(res, result.data, 'Incoming inspections fetched') }
    catch (e) { next(e) }
  }
  async createIncomingInspection(req, res, next) {
    try { const result = await qualityService.createIncomingInspection(req.body, meta(req)); sendSuccess(res, result, 'Incoming inspection created', 201) }
    catch (e) { next(e) }
  }
  async findIncomingInspectionById(req, res, next) {
    try { const result = await qualityService.findIncomingInspectionById(req.params.id); sendSuccess(res, result, 'Incoming inspection fetched') }
    catch (e) { next(e) }
  }
  async updateIncomingInspection(req, res, next) {
    try { const result = await qualityService.updateIncomingInspection(req.params.id, req.body, meta(req)); sendSuccess(res, result, 'Incoming inspection updated') }
    catch (e) { next(e) }
  }
  async deleteIncomingInspection(req, res, next) {
    try { await qualityService.deleteIncomingInspection(req.params.id, meta(req)); sendSuccess(res, null, 'Incoming inspection deleted') }
    catch (e) { next(e) }
  }

  /* ─────────── INPROCESS INSPECTION ─────────── */

  async findAllInprocessInspections(req, res, next) {
    try { const result = await qualityService.findAllInprocessInspections(req.query); sendSuccess(res, result.data, 'Inprocess inspections fetched') }
    catch (e) { next(e) }
  }
  async createInprocessInspection(req, res, next) {
    try { const result = await qualityService.createInprocessInspection(req.body, meta(req)); sendSuccess(res, result, 'Inprocess inspection created', 201) }
    catch (e) { next(e) }
  }
  async findInprocessInspectionById(req, res, next) {
    try { const result = await qualityService.findInprocessInspectionById(req.params.id); sendSuccess(res, result, 'Inprocess inspection fetched') }
    catch (e) { next(e) }
  }
  async updateInprocessInspection(req, res, next) {
    try { const result = await qualityService.updateInprocessInspection(req.params.id, req.body, meta(req)); sendSuccess(res, result, 'Inprocess inspection updated') }
    catch (e) { next(e) }
  }
  async deleteInprocessInspection(req, res, next) {
    try { await qualityService.deleteInprocessInspection(req.params.id, meta(req)); sendSuccess(res, null, 'Inprocess inspection deleted') }
    catch (e) { next(e) }
  }

  /* ─────────── FINAL INSPECTION ─────────── */

  async findAllFinalInspections(req, res, next) {
    try { const result = await qualityService.findAllFinalInspections(req.query); sendSuccess(res, result.data, 'Final inspections fetched') }
    catch (e) { next(e) }
  }
  async createFinalInspection(req, res, next) {
    try { const result = await qualityService.createFinalInspection(req.body, meta(req)); sendSuccess(res, result, 'Final inspection created', 201) }
    catch (e) { next(e) }
  }
  async findFinalInspectionById(req, res, next) {
    try { const result = await qualityService.findFinalInspectionById(req.params.id); sendSuccess(res, result, 'Final inspection fetched') }
    catch (e) { next(e) }
  }
  async updateFinalInspection(req, res, next) {
    try { const result = await qualityService.updateFinalInspection(req.params.id, req.body, meta(req)); sendSuccess(res, result, 'Final inspection updated') }
    catch (e) { next(e) }
  }
  async deleteFinalInspection(req, res, next) {
    try { await qualityService.deleteFinalInspection(req.params.id, meta(req)); sendSuccess(res, null, 'Final inspection deleted') }
    catch (e) { next(e) }
  }

  /* ─────────── FAI REPORT ─────────── */

  async findAllFAIReports(req, res, next) {
    try { const result = await qualityService.findAllFAIReports(req.query); sendSuccess(res, result.data, 'FAI reports fetched') }
    catch (e) { next(e) }
  }
  async createFAIReport(req, res, next) {
    try { const result = await qualityService.createFAIReport(req.body, meta(req)); sendSuccess(res, result, 'FAI report created', 201) }
    catch (e) { next(e) }
  }
  async findFAIReportById(req, res, next) {
    try { const result = await qualityService.findFAIReportById(req.params.id); sendSuccess(res, result, 'FAI report fetched') }
    catch (e) { next(e) }
  }
  async updateFAIReport(req, res, next) {
    try { const result = await qualityService.updateFAIReport(req.params.id, req.body, meta(req)); sendSuccess(res, result, 'FAI report updated') }
    catch (e) { next(e) }
  }
  async deleteFAIReport(req, res, next) {
    try { await qualityService.deleteFAIReport(req.params.id, meta(req)); sendSuccess(res, null, 'FAI report deleted') }
    catch (e) { next(e) }
  }

  /* ─────────── DIMENSION REPORT ─────────── */

  async findAllDimensionReports(req, res, next) {
    try { const result = await qualityService.findAllDimensionReports(req.query); sendSuccess(res, result.data, 'Dimension reports fetched') }
    catch (e) { next(e) }
  }
  async createDimensionReport(req, res, next) {
    try { const result = await qualityService.createDimensionReport(req.body, meta(req)); sendSuccess(res, result, 'Dimension report created', 201) }
    catch (e) { next(e) }
  }
  async findDimensionReportById(req, res, next) {
    try { const result = await qualityService.findDimensionReportById(req.params.id); sendSuccess(res, result, 'Dimension report fetched') }
    catch (e) { next(e) }
  }
  async updateDimensionReport(req, res, next) {
    try { const result = await qualityService.updateDimensionReport(req.params.id, req.body, meta(req)); sendSuccess(res, result, 'Dimension report updated') }
    catch (e) { next(e) }
  }
  async deleteDimensionReport(req, res, next) {
    try { await qualityService.deleteDimensionReport(req.params.id, meta(req)); sendSuccess(res, null, 'Dimension report deleted') }
    catch (e) { next(e) }
  }

  /* ─────────── INSTRUMENT ─────────── */

  async findAllInstruments(req, res, next) {
    try { const result = await qualityService.findAllInstruments(req.query); sendSuccess(res, result.data, 'Instruments fetched') }
    catch (e) { next(e) }
  }
  async createInstrument(req, res, next) {
    try { const result = await qualityService.createInstrument(req.body, meta(req)); sendSuccess(res, result, 'Instrument created', 201) }
    catch (e) { next(e) }
  }
  async findInstrumentById(req, res, next) {
    try { const result = await qualityService.findInstrumentById(req.params.id); sendSuccess(res, result, 'Instrument fetched') }
    catch (e) { next(e) }
  }
  async updateInstrument(req, res, next) {
    try { const result = await qualityService.updateInstrument(req.params.id, req.body, meta(req)); sendSuccess(res, result, 'Instrument updated') }
    catch (e) { next(e) }
  }
  async deleteInstrument(req, res, next) {
    try { await qualityService.deleteInstrument(req.params.id, meta(req)); sendSuccess(res, null, 'Instrument deleted') }
    catch (e) { next(e) }
  }
  async findCalibrationHistoryByInstrument(req, res, next) {
    try { const result = await qualityService.findCalibrationHistoryByInstrument(req.params.id); sendSuccess(res, result, 'Calibration history fetched') }
    catch (e) { next(e) }
  }
  async createCalibrationHistory(req, res, next) {
    try { const result = await qualityService.createCalibrationHistory(req.params.id, req.body, meta(req)); sendSuccess(res, result, 'Calibration recorded', 201) }
    catch (e) { next(e) }
  }

  /* ─────────── CALIBRATION PLAN ─────────── */

  async findAllCalibrationPlans(req, res, next) {
    try { const result = await qualityService.findAllCalibrationPlans(req.query); sendSuccess(res, result.data, 'Calibration plans fetched') }
    catch (e) { next(e) }
  }
  async createCalibrationPlan(req, res, next) {
    try { const result = await qualityService.createCalibrationPlan(req.body, meta(req)); sendSuccess(res, result, 'Calibration plan created', 201) }
    catch (e) { next(e) }
  }
  async findCalibrationPlanById(req, res, next) {
    try { const result = await qualityService.findCalibrationPlanById(req.params.id); sendSuccess(res, result, 'Calibration plan fetched') }
    catch (e) { next(e) }
  }
  async updateCalibrationPlan(req, res, next) {
    try { const result = await qualityService.updateCalibrationPlan(req.params.id, req.body, meta(req)); sendSuccess(res, result, 'Calibration plan updated') }
    catch (e) { next(e) }
  }
  async deleteCalibrationPlan(req, res, next) {
    try { await qualityService.deleteCalibrationPlan(req.params.id, meta(req)); sendSuccess(res, null, 'Calibration plan deleted') }
    catch (e) { next(e) }
  }

  /* ─────────── NCR ─────────── */

  async findAllNCRs(req, res, next) {
    try { const result = await qualityService.findAllNCRs(req.query); sendSuccess(res, result.data, 'NCRs fetched') }
    catch (e) { next(e) }
  }
  async getNextNCRId(req, res, next) {
    try { const ncrNo = await qualityService.nextNCRId(); sendSuccess(res, { ncrNo }, 'Next NCR ID generated') }
    catch (e) { next(e) }
  }
  async createNCR(req, res, next) {
    try { const result = await qualityService.createNCR(req.body, meta(req)); sendSuccess(res, result, 'NCR created', 201) }
    catch (e) { next(e) }
  }
  async findNCRById(req, res, next) {
    try { const result = await qualityService.findNCRById(req.params.id); sendSuccess(res, result, 'NCR fetched') }
    catch (e) { next(e) }
  }
  async updateNCR(req, res, next) {
    try { const result = await qualityService.updateNCR(req.params.id, req.body, meta(req)); sendSuccess(res, result, 'NCR updated') }
    catch (e) { next(e) }
  }
  async deleteNCR(req, res, next) {
    try { await qualityService.deleteNCR(req.params.id, meta(req)); sendSuccess(res, null, 'NCR deleted') }
    catch (e) { next(e) }
  }

  /* ─────────── NON-CONFORMANCE REPORT ─────────── */

  async findAllNonConformanceReports(req, res, next) {
    try { const result = await qualityService.findAllNonConformanceReports(req.query); sendSuccess(res, result.data, 'Non-conformance reports fetched') }
    catch (e) { next(e) }
  }
  async getNextNCRNumber(req, res, next) {
    try { const ncNumber = await qualityService.nextNCRNumber(); sendSuccess(res, { ncNumber }, 'Next NCR number generated') }
    catch (e) { next(e) }
  }
  async createNonConformanceReport(req, res, next) {
    try { const result = await qualityService.createNonConformanceReport(req.body, meta(req)); sendSuccess(res, result, 'Non-conformance report created', 201) }
    catch (e) { next(e) }
  }
  async findNonConformanceReportById(req, res, next) {
    try { const result = await qualityService.findNonConformanceReportById(req.params.id); sendSuccess(res, result, 'Non-conformance report fetched') }
    catch (e) { next(e) }
  }
  async updateNonConformanceReport(req, res, next) {
    try { const result = await qualityService.updateNonConformanceReport(req.params.id, req.body, meta(req)); sendSuccess(res, result, 'Non-conformance report updated') }
    catch (e) { next(e) }
  }
  async deleteNonConformanceReport(req, res, next) {
    try { await qualityService.deleteNonConformanceReport(req.params.id, meta(req)); sendSuccess(res, null, 'Non-conformance report deleted') }
    catch (e) { next(e) }
  }
  async addCAPARecord(req, res, next) {
    try { const result = await qualityService.addCAPARecord(req.params.id, req.body, meta(req)); sendSuccess(res, result, 'CAPA record added', 201) }
    catch (e) { next(e) }
  }
  async updateCAPARecord(req, res, next) {
    try { const result = await qualityService.updateCAPARecord(req.params.id, req.params.capaId, req.body, meta(req)); sendSuccess(res, result, 'CAPA record updated') }
    catch (e) { next(e) }
  }

  /* ─────────── CUSTOMER COMPLAINT ─────────── */

  async findAllCustomerComplaints(req, res, next) {
    try { const result = await qualityService.findAllCustomerComplaints(req.query); sendSuccess(res, result.data, 'Customer complaints fetched') }
    catch (e) { next(e) }
  }
  async getNextComplaintNumber(req, res, next) {
    try { const complaintNumber = await qualityService.nextComplaintNumber(); sendSuccess(res, { complaintNumber }, 'Next complaint number generated') }
    catch (e) { next(e) }
  }
  async createCustomerComplaint(req, res, next) {
    try { const result = await qualityService.createCustomerComplaint(req.body, meta(req)); sendSuccess(res, result, 'Customer complaint created', 201) }
    catch (e) { next(e) }
  }
  async findCustomerComplaintById(req, res, next) {
    try { const result = await qualityService.findCustomerComplaintById(req.params.id); sendSuccess(res, result, 'Customer complaint fetched') }
    catch (e) { next(e) }
  }
  async updateCustomerComplaint(req, res, next) {
    try { const result = await qualityService.updateCustomerComplaint(req.params.id, req.body, meta(req)); sendSuccess(res, result, 'Customer complaint updated') }
    catch (e) { next(e) }
  }
  async deleteCustomerComplaint(req, res, next) {
    try { await qualityService.deleteCustomerComplaint(req.params.id, meta(req)); sendSuccess(res, null, 'Customer complaint deleted') }
    catch (e) { next(e) }
  }
  async escalateComplaintToNCR(req, res, next) {
    try { const result = await qualityService.escalateComplaintToNCR(req.params.id, meta(req)); sendSuccess(res, result, 'Complaint escalated to NCR', 201) }
    catch (e) { next(e) }
  }

  async getStats(req, res, next) {
    try { const result = await qualityService.getStats(req.query); sendSuccess(res, result, 'Quality stats fetched') }
    catch (e) { next(e) }
  }
}

module.exports = { QualityController, qualityController: new QualityController() }
