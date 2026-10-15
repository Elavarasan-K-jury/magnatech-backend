const { productionService } = require('../services')
const { sendSuccess } = require('@aerospace/shared-utils')
const { Batch, RouteCard, RouteCardLine, Tool, FixtureDetail } = require('../models')

function meta(req) {
  return { ip: req.ip, userAgent: req.headers['user-agent'], userId: req.user?.id }
}

class ProductionController {

  /* ─────────── OPTIONS (lightweight pickers) ─────────── */

  async getBatchOptions(_req, res, next) {
    try {
      const rows = await Batch.findAll({
        attributes: ['id', 'batchNumber', 'productId', 'productNo', 'productName', 'batchQuantity'],
        order: [['createdAt', 'DESC']],
      })
      sendSuccess(res, rows)
    } catch (e) { next(e) }
  }

  async getRouteCardOptions(_req, res, next) {
    try {
      const cards = await RouteCard.findAll({
        attributes: ['id', 'routeCardNo', 'partNumberName', 'workOrderBatchNumber', 'status'],
        order: [['createdAt', 'DESC']],
      })
      const lines = await RouteCardLine.findAll({
        attributes: ['id', 'routeCardId'],
        where: { routeCardId: cards.map((c) => c.id) },
      })
      const byCard = {}
      for (const l of lines) {
        if (!byCard[l.routeCardId]) byCard[l.routeCardId] = []
        byCard[l.routeCardId].push({ id: l.id })
      }
      const rows = cards.map((c) => ({ ...c.toJSON(), lines: byCard[c.id] || [] }))
      sendSuccess(res, rows)
    } catch (e) { next(e) }
  }

  async getToolOptions(_req, res, next) {
    try {
      const rows = await Tool.findAll({
        attributes: ['id', 'partNumber', 'description'],
        order: [['createdAt', 'DESC']],
      })
      sendSuccess(res, rows)
    } catch (e) { next(e) }
  }

  async getFixtureDetailOptions(_req, res, next) {
    try {
      const rows = await FixtureDetail.findAll({
        attributes: ['id', 'fixtureId', 'fixtureName', 'linkedMachine'],
        order: [['createdAt', 'DESC']],
      })
      sendSuccess(res, rows)
    } catch (e) { next(e) }
  }

  /* ─────────── ROUTE CARD ─────────── */

  async findAllRouteCards(req, res, next) {
    try { const result = await productionService.findAllRouteCards(req.query); sendSuccess(res, result.data, 'Route cards fetched') }
    catch (e) { next(e) }
  }
  async createRouteCard(req, res, next) {
    try { const result = await productionService.createRouteCard(req.body, meta(req)); sendSuccess(res, result, 'Route card created', 201) }
    catch (e) { next(e) }
  }
  async findRouteCardById(req, res, next) {
    try { const result = await productionService.findRouteCardById(req.params.id); sendSuccess(res, result, 'Route card fetched') }
    catch (e) { next(e) }
  }
  async updateRouteCard(req, res, next) {
    try { const result = await productionService.updateRouteCard(req.params.id, req.body, meta(req)); sendSuccess(res, result, 'Route card updated') }
    catch (e) { next(e) }
  }
  async deleteRouteCard(req, res, next) {
    try { await productionService.deleteRouteCard(req.params.id, meta(req)); sendSuccess(res, null, 'Route card deleted') }
    catch (e) { next(e) }
  }

  /* ─────────── ROUTE CARD LINE ─────────── */

  async findAllRouteCardLines(req, res, next) {
    try { const result = await productionService.findAllRouteCardLines(req.query); sendSuccess(res, result.data, 'Route card lines fetched') }
    catch (e) { next(e) }
  }
  async createRouteCardLine(req, res, next) {
    try { const result = await productionService.createRouteCardLine(req.body, meta(req)); sendSuccess(res, result, 'Route card line created', 201) }
    catch (e) { next(e) }
  }
  async findRouteCardLineById(req, res, next) {
    try { const result = await productionService.findRouteCardLineById(req.params.id); sendSuccess(res, result, 'Route card line fetched') }
    catch (e) { next(e) }
  }
  async updateRouteCardLine(req, res, next) {
    try { const result = await productionService.updateRouteCardLine(req.params.id, req.body, meta(req)); sendSuccess(res, result, 'Route card line updated') }
    catch (e) { next(e) }
  }
  async deleteRouteCardLine(req, res, next) {
    try { await productionService.deleteRouteCardLine(req.params.id, meta(req)); sendSuccess(res, null, 'Route card line deleted') }
    catch (e) { next(e) }
  }

  /* ─────────── MACHINE SCHEDULE ─────────── */

  async findAllMachineSchedules(req, res, next) {
    try { const result = await productionService.findAllMachineSchedules(req.query); sendSuccess(res, result.data, 'Machine schedules fetched') }
    catch (e) { next(e) }
  }
  async createMachineSchedule(req, res, next) {
    try { const result = await productionService.createMachineSchedule(req.body, meta(req)); sendSuccess(res, result, 'Machine schedule created', 201) }
    catch (e) { next(e) }
  }
  async findMachineScheduleById(req, res, next) {
    try { const result = await productionService.findMachineScheduleById(req.params.id); sendSuccess(res, result, 'Machine schedule fetched') }
    catch (e) { next(e) }
  }
  async updateMachineSchedule(req, res, next) {
    try { const result = await productionService.updateMachineSchedule(req.params.id, req.body, meta(req)); sendSuccess(res, result, 'Machine schedule updated') }
    catch (e) { next(e) }
  }
  async deleteMachineSchedule(req, res, next) {
    try { await productionService.deleteMachineSchedule(req.params.id, meta(req)); sendSuccess(res, null, 'Machine schedule deleted') }
    catch (e) { next(e) }
  }

  /* ─────────── LOG ENTRY ─────────── */

  async findAllLogEntries(req, res, next) {
    try { const result = await productionService.findAllLogEntries(req.query); sendSuccess(res, result.data, 'Log entries fetched') }
    catch (e) { next(e) }
  }
  async createLogEntry(req, res, next) {
    try { const result = await productionService.createLogEntry(req.body, meta(req)); sendSuccess(res, result, 'Log entry created', 201) }
    catch (e) { next(e) }
  }
  async findLogEntryById(req, res, next) {
    try { const result = await productionService.findLogEntryById(req.params.id); sendSuccess(res, result, 'Log entry fetched') }
    catch (e) { next(e) }
  }
  async updateLogEntry(req, res, next) {
    try { const result = await productionService.updateLogEntry(req.params.id, req.body, meta(req)); sendSuccess(res, result, 'Log entry updated') }
    catch (e) { next(e) }
  }
  async deleteLogEntry(req, res, next) {
    try { await productionService.deleteLogEntry(req.params.id, meta(req)); sendSuccess(res, null, 'Log entry deleted') }
    catch (e) { next(e) }
  }

  /* ─────────── FIXTURE DETAIL ─────────── */

  async findAllFixtureDetails(req, res, next) {
    try { const result = await productionService.findAllFixtureDetails(req.query); sendSuccess(res, result.data, 'Fixture details fetched') }
    catch (e) { next(e) }
  }
  async createFixtureDetail(req, res, next) {
    try { const result = await productionService.createFixtureDetail(req.body, meta(req)); sendSuccess(res, result, 'Fixture detail created', 201) }
    catch (e) { next(e) }
  }
  async findFixtureDetailById(req, res, next) {
    try { const result = await productionService.findFixtureDetailById(req.params.id); sendSuccess(res, result, 'Fixture detail fetched') }
    catch (e) { next(e) }
  }
  async updateFixtureDetail(req, res, next) {
    try { const result = await productionService.updateFixtureDetail(req.params.id, req.body, meta(req)); sendSuccess(res, result, 'Fixture detail updated') }
    catch (e) { next(e) }
  }
  async deleteFixtureDetail(req, res, next) {
    try { await productionService.deleteFixtureDetail(req.params.id, meta(req)); sendSuccess(res, null, 'Fixture detail deleted') }
    catch (e) { next(e) }
  }

  async getStats(req, res, next) {
    try { const result = await productionService.getStats(req.query); sendSuccess(res, result, 'Production stats fetched') }
    catch (e) { next(e) }
  }

  /* ─────────── BATCH ─────────── */

  async findAllBatches(req, res, next) {
    try { const result = await productionService.findAllBatches(req.query); sendSuccess(res, result.data, 'Batches fetched') }
    catch (e) { next(e) }
  }
  async createBatch(req, res, next) {
    try { const result = await productionService.createBatch(req.body, meta(req)); sendSuccess(res, result, 'Batch created', 201) }
    catch (e) { next(e) }
  }
  async findBatchById(req, res, next) {
    try { const result = await productionService.findBatchById(req.params.id); sendSuccess(res, result, 'Batch fetched') }
    catch (e) { next(e) }
  }
  async updateBatch(req, res, next) {
    try { const result = await productionService.updateBatch(req.params.id, req.body, meta(req)); sendSuccess(res, result, 'Batch updated') }
    catch (e) { next(e) }
  }
  async deleteBatch(req, res, next) {
    try { await productionService.deleteBatch(req.params.id, meta(req)); sendSuccess(res, null, 'Batch deleted') }
    catch (e) { next(e) }
  }

  /* ─────────── TOOL ─────────── */

  async findAllTools(req, res, next) {
    try { const result = await productionService.findAllTools(req.query); sendSuccess(res, result.data, 'Tools fetched') }
    catch (e) { next(e) }
  }
  async createTool(req, res, next) {
    try { const result = await productionService.createTool(req.body, meta(req)); sendSuccess(res, result, 'Tool created', 201) }
    catch (e) { next(e) }
  }
  async findToolById(req, res, next) {
    try { const result = await productionService.findToolById(req.params.id); sendSuccess(res, result, 'Tool fetched') }
    catch (e) { next(e) }
  }
  async updateTool(req, res, next) {
    try { const result = await productionService.updateTool(req.params.id, req.body, meta(req)); sendSuccess(res, result, 'Tool updated') }
    catch (e) { next(e) }
  }
  async deleteTool(req, res, next) {
    try { await productionService.deleteTool(req.params.id, meta(req)); sendSuccess(res, null, 'Tool deleted') }
    catch (e) { next(e) }
  }
}

module.exports = { ProductionController, productionController: new ProductionController() }
