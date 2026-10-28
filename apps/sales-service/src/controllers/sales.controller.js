const { salesService } = require('../services')
const { sendSuccess } = require('@aerospace/shared-utils')
const { SalesCustomer, Quotation, QuotationLine, CustomerOrder, CustomerOrderLine, WorkOrder, SaleInvoice } = require('../models')

function meta(req) {
  return { ip: req.ip, userAgent: req.headers['user-agent'], userId: req.user?.id }
}

class SalesController {

  /* ─────────── SALES CUSTOMER ─────────── */

  async findAllCustomers(req, res, next) {
    try { const result = await salesService.findAllCustomers(req.query); sendSuccess(res, result.data, 'Customers fetched') }
    catch (e) { next(e) }
  }
  async createCustomer(req, res, next) {
    try { const result = await salesService.createCustomer(req.body, meta(req)); sendSuccess(res, result, 'Customer created', 201) }
    catch (e) { next(e) }
  }
  async findCustomerById(req, res, next) {
    try { const result = await salesService.findCustomerById(req.params.id); sendSuccess(res, result, 'Customer fetched') }
    catch (e) { next(e) }
  }
  async updateCustomer(req, res, next) {
    try { const result = await salesService.updateCustomer(req.params.id, req.body, meta(req)); sendSuccess(res, result, 'Customer updated') }
    catch (e) { next(e) }
  }
  async deleteCustomer(req, res, next) {
    try { await salesService.deleteCustomer(req.params.id, meta(req)); sendSuccess(res, null, 'Customer deleted') }
    catch (e) { next(e) }
  }
  async getCustomerOptions(_req, res, next) {
    try {
      const rows = await SalesCustomer.findAll({ attributes: ['id', 'customerId', 'customerName'], order: [['customerName', 'ASC']] })
      sendSuccess(res, rows)
    }
    catch (e) { next(e) }
  }

  /* ─────────── QUOTATION ─────────── */

  async findAllQuotations(req, res, next) {
    try { const result = await salesService.findAllQuotations(req.query); sendSuccess(res, result.data, 'Quotations fetched') }
    catch (e) { next(e) }
  }
  async createQuotation(req, res, next) {
    try { const result = await salesService.createQuotation(req.body, meta(req)); sendSuccess(res, result, 'Quotation created', 201) }
    catch (e) { next(e) }
  }
  async findQuotationById(req, res, next) {
    try { const result = await salesService.findQuotationById(req.params.id); sendSuccess(res, result, 'Quotation fetched') }
    catch (e) { next(e) }
  }
  async updateQuotation(req, res, next) {
    try { const result = await salesService.updateQuotation(req.params.id, req.body, meta(req)); sendSuccess(res, result, 'Quotation updated') }
    catch (e) { next(e) }
  }
  async deleteQuotation(req, res, next) {
    try { await salesService.deleteQuotation(req.params.id, meta(req)); sendSuccess(res, null, 'Quotation deleted') }
    catch (e) { next(e) }
  }
  async getQuotationOptions(_req, res, next) {
    try {
      const rows = await Quotation.findAll({
        attributes: ['id', 'quotationReference', 'customerName'],
        include: [{ model: QuotationLine, as: 'lines', attributes: ['id', 'productNoName', 'revision', 'orderReceived', 'productId'] }],
        order: [['createdAt', 'DESC']],
      })
      sendSuccess(res, rows)
    }
    catch (e) { next(e) }
  }

  /* ─────────── CUSTOMER ORDER ─────────── */

  async findAllCustomerOrders(req, res, next) {
    try { const result = await salesService.findAllCustomerOrders(req.query); sendSuccess(res, result.data, 'Customer orders fetched') }
    catch (e) { next(e) }
  }
  async createCustomerOrder(req, res, next) {
    try { const result = await salesService.createCustomerOrder(req.body, meta(req)); sendSuccess(res, result, 'Customer order created', 201) }
    catch (e) { next(e) }
  }
  async findCustomerOrderById(req, res, next) {
    try { const result = await salesService.findCustomerOrderById(req.params.id); sendSuccess(res, result, 'Customer order fetched') }
    catch (e) { next(e) }
  }
  async updateCustomerOrder(req, res, next) {
    try { const result = await salesService.updateCustomerOrder(req.params.id, req.body, meta(req)); sendSuccess(res, result, 'Customer order updated') }
    catch (e) { next(e) }
  }
  async deleteCustomerOrder(req, res, next) {
    try { await salesService.deleteCustomerOrder(req.params.id, meta(req)); sendSuccess(res, null, 'Customer order deleted') }
    catch (e) { next(e) }
  }
  async getCustomerOrderOptions(_req, res, next) {
    try {
      const rows = await CustomerOrder.findAll({
        attributes: ['id', 'orderNumber', 'customerName', 'partNumberName', 'isRepeatOrder'],
        include: [{ model: CustomerOrderLine, as: 'lines', attributes: ['id', 'productNoName', 'quantity', 'revision'] }],
        order: [['createdAt', 'DESC']],
      })
      sendSuccess(res, rows)
    }
    catch (e) { next(e) }
  }

  /* ─────────── WORK ORDER / SALE ORDER ─────────── */

  async findAllWorkOrders(req, res, next) {
    try { const result = await salesService.findAllWorkOrders(req.query); sendSuccess(res, result.data, 'Work orders fetched') }
    catch (e) { next(e) }
  }
  async createWorkOrder(req, res, next) {
    try { const result = await salesService.createWorkOrder(req.body, meta(req)); sendSuccess(res, result, 'Work order created', 201) }
    catch (e) { next(e) }
  }
  async findWorkOrderById(req, res, next) {
    try { const result = await salesService.findWorkOrderById(req.params.id); sendSuccess(res, result, 'Work order fetched') }
    catch (e) { next(e) }
  }
  async updateWorkOrder(req, res, next) {
    try { const result = await salesService.updateWorkOrder(req.params.id, req.body, meta(req)); sendSuccess(res, result, 'Work order updated') }
    catch (e) { next(e) }
  }
  async deleteWorkOrder(req, res, next) {
    try { await salesService.deleteWorkOrder(req.params.id, meta(req)); sendSuccess(res, null, 'Work order deleted') }
    catch (e) { next(e) }
  }
  async getWorkOrderOptions(_req, res, next) {
    try {
      const rows = await WorkOrder.findAll({
        attributes: ['id', 'workOrderBatchNumber', 'customerOrderNumber', 'partNumberName', 'revision', 'quantity'],
        order: [['createdAt', 'DESC']],
      })
      sendSuccess(res, rows)
    }
    catch (e) { next(e) }
  }

  /* ─────────── SALE INVOICE ─────────── */

  async findAllSaleInvoices(req, res, next) {
    try { const result = await salesService.findAllSaleInvoices(req.query); sendSuccess(res, result.data, 'Sale invoices fetched') }
    catch (e) { next(e) }
  }
  async createSaleInvoice(req, res, next) {
    try { const result = await salesService.createSaleInvoice(req.body, meta(req)); sendSuccess(res, result, 'Sale invoice created', 201) }
    catch (e) { next(e) }
  }
  async findSaleInvoiceById(req, res, next) {
    try { const result = await salesService.findSaleInvoiceById(req.params.id); sendSuccess(res, result, 'Sale invoice fetched') }
    catch (e) { next(e) }
  }
  async updateSaleInvoice(req, res, next) {
    try { const result = await salesService.updateSaleInvoice(req.params.id, req.body, meta(req)); sendSuccess(res, result, 'Sale invoice updated') }
    catch (e) { next(e) }
  }
  async deleteSaleInvoice(req, res, next) {
    try { await salesService.deleteSaleInvoice(req.params.id, meta(req)); sendSuccess(res, null, 'Sale invoice deleted') }
    catch (e) { next(e) }
  }
  async getSaleInvoiceOptions(_req, res, next) {
    try {
      const rows = await SaleInvoice.findAll({
        attributes: ['id', 'invoiceNumber', 'customerName', 'status'],
        order: [['createdAt', 'DESC']],
      })
      sendSuccess(res, rows)
    }
    catch (e) { next(e) }
  }

  async getStats(req, res, next) {
    try { const result = await salesService.getStats(req.query); sendSuccess(res, result, 'Sales stats fetched') }
    catch (e) { next(e) }
  }
}

module.exports = { SalesController, salesController: new SalesController() }
