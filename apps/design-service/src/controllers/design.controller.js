const { designService } = require('../services')
const { sendSuccess } = require('@aerospace/shared-utils')

class DesignController {
  /* ─────────── DESIGN INPUT REPORTS ─────────── */

  async findAllInputReports(req, res, next) {
    try { const result = await designService.findAll('inputReport', req.query); sendSuccess(res, result, 'Design input reports fetched') }
    catch (e) { next(e) }
  }
  async createInputReport(req, res, next) {
    try { const result = await designService.create('inputReport', req.body); sendSuccess(res, result, 'Design input report created', 201) }
    catch (e) { next(e) }
  }
  async findInputReportById(req, res, next) {
    try { const result = await designService.findById('inputReport', req.params.id); sendSuccess(res, result, 'Design input report fetched') }
    catch (e) { next(e) }
  }
  async updateInputReport(req, res, next) {
    try { const result = await designService.update('inputReport', req.params.id, req.body); sendSuccess(res, result, 'Design input report updated') }
    catch (e) { next(e) }
  }
  async deleteInputReport(req, res, next) {
    try { await designService.delete('inputReport', req.params.id); sendSuccess(res, null, 'Design input report deleted') }
    catch (e) { next(e) }
  }

  /* ─────────── DESIGN PLAN REVIEWS ─────────── */

  async findAllPlanReviews(req, res, next) {
    try { const result = await designService.findAll('planReview', req.query); sendSuccess(res, result, 'Design plan reviews fetched') }
    catch (e) { next(e) }
  }
  async createPlanReview(req, res, next) {
    try { const result = await designService.create('planReview', req.body); sendSuccess(res, result, 'Design plan review created', 201) }
    catch (e) { next(e) }
  }
  async findPlanReviewById(req, res, next) {
    try { const result = await designService.findById('planReview', req.params.id); sendSuccess(res, result, 'Design plan review fetched') }
    catch (e) { next(e) }
  }
  async updatePlanReview(req, res, next) {
    try { const result = await designService.update('planReview', req.params.id, req.body); sendSuccess(res, result, 'Design plan review updated') }
    catch (e) { next(e) }
  }
  async deletePlanReview(req, res, next) {
    try { await designService.delete('planReview', req.params.id); sendSuccess(res, null, 'Design plan review deleted') }
    catch (e) { next(e) }
  }

  /* ─────────── DESIGN OUTPUT DOCUMENTS ─────────── */

  async findAllOutputDocuments(req, res, next) {
    try { const result = await designService.findAll('outputDocument', req.query); sendSuccess(res, result, 'Design output documents fetched') }
    catch (e) { next(e) }
  }
  async createOutputDocument(req, res, next) {
    try { const result = await designService.create('outputDocument', req.body); sendSuccess(res, result, 'Design output document created', 201) }
    catch (e) { next(e) }
  }
  async findOutputDocumentById(req, res, next) {
    try { const result = await designService.findById('outputDocument', req.params.id); sendSuccess(res, result, 'Design output document fetched') }
    catch (e) { next(e) }
  }
  async updateOutputDocument(req, res, next) {
    try { const result = await designService.update('outputDocument', req.params.id, req.body); sendSuccess(res, result, 'Design output document updated') }
    catch (e) { next(e) }
  }
  async deleteOutputDocument(req, res, next) {
    try { await designService.delete('outputDocument', req.params.id); sendSuccess(res, null, 'Design output document deleted') }
    catch (e) { next(e) }
  }
}

const designController = new DesignController()

module.exports = { DesignController, designController }
