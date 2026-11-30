const { sendSuccess, sendPaginated } = require('@aerospace/shared-utils')
const { outsourcingService } = require('../services/outsourcing.service')

class OutsourcingController {
  async findAllOrders(req, res, next) {
    try {
      const result = await outsourcingService.findAllOutsourcingOrders(req.query)
      sendSuccess(res, result.data, 'Outsourcing orders fetched')
    } catch (err) { next(err) }
  }

  async createOrder(req, res, next) {
    try {
      const result = await outsourcingService.createOutsourcingOrder(req.body)
      sendSuccess(res, result, 'Outsourcing order created', 201)
    } catch (err) { next(err) }
  }

  async findOrderById(req, res, next) {
    try {
      const result = await outsourcingService.findOutsourcingOrderById(req.params.id)
      sendSuccess(res, result, 'Outsourcing order fetched')
    } catch (err) { next(err) }
  }

  async updateOrder(req, res, next) {
    try {
      const result = await outsourcingService.updateOutsourcingOrder(req.params.id, req.body)
      sendSuccess(res, result, 'Outsourcing order updated')
    } catch (err) { next(err) }
  }

  async acceptOrder(req, res, next) {
    try {
      const result = await outsourcingService.acceptOutsourcingOrder(req.params.id)
      sendSuccess(res, result, 'Outsourcing order accepted')
    } catch (err) { next(err) }
  }

  async deleteOrder(req, res, next) {
    try {
      await outsourcingService.deleteOutsourcingOrder(req.params.id)
      sendSuccess(res, null, 'Outsourcing order deleted')
    } catch (err) { next(err) }
  }

  async getRmPicklist(req, res, next) {
    try {
      const result = await outsourcingService.findOutsourcingRmPicklist(req.query)
      sendPaginated(
        res,
        result.data,
        { total: result.total, page: result.page, limit: result.limit },
        'RM picklist fetched'
      )
    } catch (err) { next(err) }
  }

  async getLastPurchases(req, res, next) {
    try {
      const raw = req.query.subAssemblyIds ?? req.query.subAssemblyId ?? ''
      const subAssemblyIds = Array.isArray(raw) ? raw : String(raw).split(',')
      const result = await outsourcingService.getLastOutsourcingPurchases(subAssemblyIds, {
        excludeOrderId: req.query.excludeOrderId || null,
      })
      sendSuccess(res, result, 'Last outsourcing purchases fetched')
    } catch (err) { next(err) }
  }

  async findAllInwards(req, res, next) {
    try {
      const result = await outsourcingService.findAllOutsourcingInwards(req.query)
      sendSuccess(res, result.data, 'Outsourcing inwards fetched')
    } catch (err) { next(err) }
  }

  async findInwardById(req, res, next) {
    try {
      const result = await outsourcingService.findOutsourcingInwardById(req.params.id)
      sendSuccess(res, result, 'Outsourcing inward fetched')
    } catch (err) { next(err) }
  }

  async createInward(req, res, next) {
    try {
      const result = await outsourcingService.createOutsourcingInward(req.body)
      sendSuccess(res, result, 'Outsourcing inward created', 201)
    } catch (err) { next(err) }
  }

  async updateInward(req, res, next) {
    try {
      const result = await outsourcingService.updateOutsourcingInward(req.params.id, req.body)
      sendSuccess(res, result, 'Outsourcing inward updated')
    } catch (err) { next(err) }
  }

  async inspectInward(req, res, next) {
    try {
      const result = await outsourcingService.inspectOutsourcingInward(req.params.id, req.body)
      sendSuccess(res, result, 'Outsourcing inward inspected')
    } catch (err) { next(err) }
  }

  async deleteInward(req, res, next) {
    try {
      await outsourcingService.deleteOutsourcingInward(req.params.id)
      sendSuccess(res, null, 'Outsourcing inward deleted')
    } catch (err) { next(err) }
  }
}

const outsourcingController = new OutsourcingController()

module.exports = { OutsourcingController, outsourcingController }
