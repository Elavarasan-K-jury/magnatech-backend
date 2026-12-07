const { designService } = require('../services')
const { sendSuccess } = require('@aerospace/shared-utils')

class DesignController {
  /* ─────────── DESIGN INPUT REPORTS ─────────── */

  async findAllInputReports(req, res, next) {
    try { const result = await designService.findAll('inputReport', req.query); sendSuccess(res, result, 'Design input reports fetched') }
    catch (e) { next(e) }
  }
  async createInputReport(req, res, next) {
    try { const result = await designService.createInputReport(req.body, req.user); sendSuccess(res, result, 'Design input report created', 201) }
    catch (e) { next(e) }
  }
  async findInputReportById(req, res, next) {
    try { const result = await designService.findInputReportById(req.params.id); sendSuccess(res, result, 'Design input report fetched') }
    catch (e) { next(e) }
  }
  async updateInputReport(req, res, next) {
    try { const result = await designService.updateInputReport(req.params.id, req.body, req.user); sendSuccess(res, result, 'Design input report updated') }
    catch (e) { next(e) }
  }
  async submitInputReport(req, res, next) {
    try { const result = await designService.submitInputReport(req.params.id, req.user); sendSuccess(res, result, 'Design input report submitted for review') }
    catch (e) { next(e) }
  }
  async reviewInputReport(req, res, next) {
    try { const result = await designService.reviewInputReport(req.params.id, req.user, req.body.comments); sendSuccess(res, result, 'Design input report reviewed') }
    catch (e) { next(e) }
  }
  async approveInputReport(req, res, next) {
    try { const result = await designService.approveInputReport(req.params.id, req.user, req.body.comments); sendSuccess(res, result, 'Design input report approved') }
    catch (e) { next(e) }
  }
  async reopenInputReport(req, res, next) {
    try { const result = await designService.reopenInputReport(req.params.id, req.user, req.body.comments); sendSuccess(res, result, 'Design input report reopened for correction') }
    catch (e) { next(e) }
  }
  async deleteInputReport(req, res, next) {
    try { await designService.deleteInputReport(req.params.id); sendSuccess(res, null, 'Design input report deleted') }
    catch (e) { next(e) }
  }

  /* ─────────── DESIGN PLAN REVIEWS ─────────── */

  async findAllPlanReviews(req, res, next) {
    try { const result = await designService.findAll('planReview', req.query); sendSuccess(res, result, 'Design plan reviews fetched') }
    catch (e) { next(e) }
  }
  async createPlanReview(req, res, next) {
    try { const result = await designService.createPlanReview(req.body, req.user); sendSuccess(res, result, 'Design plan review created', 201) }
    catch (e) { next(e) }
  }
  async findPlanReviewById(req, res, next) {
    try { const result = await designService.findPlanReviewById(req.params.id); sendSuccess(res, result, 'Design plan review fetched') }
    catch (e) { next(e) }
  }
  async updatePlanReview(req, res, next) {
    try { const result = await designService.updatePlanReview(req.params.id, req.body, req.user); sendSuccess(res, result, 'Design plan review updated') }
    catch (e) { next(e) }
  }
  async submitPlanReview(req, res, next) {
    try { const result = await designService.submitPlanReview(req.params.id, req.user); sendSuccess(res, result, 'Design plan review submitted for review') }
    catch (e) { next(e) }
  }
  async reviewPlanReview(req, res, next) {
    try { const result = await designService.reviewPlanReview(req.params.id, req.user, req.body.comments, req.body.reviewDate); sendSuccess(res, result, 'Design plan review reviewed') }
    catch (e) { next(e) }
  }
  async approvePlanReview(req, res, next) {
    try { const result = await designService.approvePlanReview(req.params.id, req.user, req.body.comments, req.body.approvedDate); sendSuccess(res, result, 'Design plan review approved') }
    catch (e) { next(e) }
  }
  async reopenPlanReview(req, res, next) {
    try { const result = await designService.reopenPlanReview(req.params.id, req.user, req.body.comments); sendSuccess(res, result, 'Design plan review reopened for correction') }
    catch (e) { next(e) }
  }
  async deletePlanReview(req, res, next) {
    try { await designService.deletePlanReview(req.params.id); sendSuccess(res, null, 'Design plan review deleted') }
    catch (e) { next(e) }
  }

  /* ─────────── DESIGN OUTPUT DOCUMENTS ─────────── */

  async findAllOutputDocuments(req, res, next) {
    try { const result = await designService.findAll('outputDocument', req.query); sendSuccess(res, result, 'Design output documents fetched') }
    catch (e) { next(e) }
  }
  async createOutputDocument(req, res, next) {
    try { const result = await designService.createOutputDocument(req.body, req.user); sendSuccess(res, result, 'Design output document list created', 201) }
    catch (e) { next(e) }
  }
  async findOutputDocumentById(req, res, next) {
    try { const result = await designService.findOutputDocumentById(req.params.id); sendSuccess(res, result, 'Design output document list fetched') }
    catch (e) { next(e) }
  }
  async updateOutputDocument(req, res, next) {
    try { const result = await designService.updateOutputDocument(req.params.id, req.body, req.user); sendSuccess(res, result, 'Design output document list updated') }
    catch (e) { next(e) }
  }
  async submitOutputDocument(req, res, next) {
    try { const result = await designService.submitOutputDocument(req.params.id, req.user); sendSuccess(res, result, 'Design output document list submitted for review') }
    catch (e) { next(e) }
  }
  async reviewOutputDocument(req, res, next) {
    try { const result = await designService.reviewOutputDocument(req.params.id, req.user, req.body.comments); sendSuccess(res, result, 'Design output document list reviewed') }
    catch (e) { next(e) }
  }
  async approveOutputDocument(req, res, next) {
    try { const result = await designService.approveOutputDocument(req.params.id, req.user, req.body.comments); sendSuccess(res, result, 'Design output document list approved') }
    catch (e) { next(e) }
  }
  async reopenOutputDocument(req, res, next) {
    try { const result = await designService.reopenOutputDocument(req.params.id, req.user, req.body.comments); sendSuccess(res, result, 'Design output document list reopened for correction') }
    catch (e) { next(e) }
  }
  async deleteOutputDocument(req, res, next) {
    try { await designService.deleteOutputDocument(req.params.id); sendSuccess(res, null, 'Design output document list deleted') }
    catch (e) { next(e) }
  }
}

const designController = new DesignController()

module.exports = { DesignController, designController }
