const { Op } = require('sequelize')
const { SalesCustomer, Quotation, CustomerOrder, WorkOrder, SaleInvoice } = require('../models')
const { AppError, NotFoundError } = require('@aerospace/shared-utils')

class SalesService {

  /* ─────────── SALES CUSTOMER ─────────── */

  async findAllCustomers(query) {
    const { search, customerSegment, isCustomerActive, page = 1, limit = 50 } = query
    const where = {}
    if (search) {
      where[Op.or] = [
        { customerName: { [Op.iLike]: `%${search}%` } },
        { customerId: { [Op.iLike]: `%${search}%` } },
        { contactPerson1: { [Op.iLike]: `%${search}%` } },
        { phone1: { [Op.iLike]: `%${search}%` } },
      ]
    }
    if (customerSegment) where.customerSegment = customerSegment
    if (isCustomerActive !== undefined) where.isCustomerActive = isCustomerActive === 'true'
    const offset = (page - 1) * limit
    const { rows, count } = await SalesCustomer.findAndCountAll({ where, offset, limit: parseInt(limit), order: [['customerName', 'ASC']] })
    return { data: rows, total: count, page: parseInt(page), limit: parseInt(limit) }
  }

  async createCustomer(data) {
    return SalesCustomer.create(data)
  }

  async findCustomerById(id) {
    const customer = await SalesCustomer.findByPk(id)
    if (!customer) throw new NotFoundError('Customer')
    return customer
  }

  async updateCustomer(id, data) {
    const customer = await this.findCustomerById(id)
    await customer.update(data)
    return customer
  }

  async deleteCustomer(id) {
    const customer = await this.findCustomerById(id)
    await customer.destroy()
    return { id }
  }

  /* ─────────── QUOTATION ─────────── */

  async findAllQuotations(query) {
    const { search, customerName, orderReceived, page = 1, limit = 50 } = query
    const where = {}
    if (search) {
      where[Op.or] = [
        { quotationReference: { [Op.iLike]: `%${search}%` } },
        { customerName: { [Op.iLike]: `%${search}%` } },
        { partNumberName: { [Op.iLike]: `%${search}%` } },
      ]
    }
    if (customerName) where.customerName = { [Op.iLike]: `%${customerName}%` }
    if (orderReceived !== undefined) where.orderReceived = orderReceived === 'true'
    const offset = (page - 1) * limit
    const { rows, count } = await Quotation.findAndCountAll({ where, offset, limit: parseInt(limit), order: [['date', 'DESC']] })
    return { data: rows, total: count, page: parseInt(page), limit: parseInt(limit) }
  }

  async createQuotation(data) {
    return Quotation.create(data)
  }

  async findQuotationById(id) {
    const quotation = await Quotation.findByPk(id)
    if (!quotation) throw new NotFoundError('Quotation')
    return quotation
  }

  async updateQuotation(id, data) {
    const quotation = await this.findQuotationById(id)
    await quotation.update(data)
    return quotation
  }

  async deleteQuotation(id) {
    const quotation = await this.findQuotationById(id)
    await quotation.destroy()
    return { id }
  }

  /* ─────────── CUSTOMER ORDER ─────────── */

  async findAllCustomerOrders(query) {
    const { search, customerName, page = 1, limit = 50 } = query
    const where = {}
    if (search) {
      where[Op.or] = [
        { orderNumber: { [Op.iLike]: `%${search}%` } },
        { customerName: { [Op.iLike]: `%${search}%` } },
        { partNumberName: { [Op.iLike]: `%${search}%` } },
      ]
    }
    if (customerName) where.customerName = { [Op.iLike]: `%${customerName}%` }
    const offset = (page - 1) * limit
    const { rows, count } = await CustomerOrder.findAndCountAll({ where, offset, limit: parseInt(limit), order: [['date', 'DESC']] })
    return { data: rows, total: count, page: parseInt(page), limit: parseInt(limit) }
  }

  async createCustomerOrder(data) {
    return CustomerOrder.create(data)
  }

  async findCustomerOrderById(id) {
    const order = await CustomerOrder.findByPk(id)
    if (!order) throw new NotFoundError('Customer Order')
    return order
  }

  async updateCustomerOrder(id, data) {
    const order = await this.findCustomerOrderById(id)
    await order.update(data)
    return order
  }

  async deleteCustomerOrder(id) {
    const order = await this.findCustomerOrderById(id)
    await order.destroy()
    return { id }
  }

  /* ─────────── WORK ORDER / SALE ORDER ─────────── */

  async findAllWorkOrders(query) {
    const { search, customerOrderId, page = 1, limit = 50 } = query
    const where = {}
    if (search) {
      where[Op.or] = [
        { workOrderBatchNumber: { [Op.iLike]: `%${search}%` } },
        { customerOrderNumber: { [Op.iLike]: `%${search}%` } },
        { partNumberName: { [Op.iLike]: `%${search}%` } },
      ]
    }
    if (customerOrderId) where.customerOrderId = { [Op.iLike]: `%${customerOrderId}%` }
    const offset = (page - 1) * limit
    const { rows, count } = await WorkOrder.findAndCountAll({ where, offset, limit: parseInt(limit), order: [['workOrderDate', 'DESC']] })
    return { data: rows, total: count, page: parseInt(page), limit: parseInt(limit) }
  }

  async createWorkOrder(data) {
    const order = await WorkOrder.create(data)
    if (data.customerOrderNumber) {
      const custOrder = await CustomerOrder.findOne({ where: { orderNumber: data.customerOrderNumber } })
      if (custOrder) {
        await order.update({ customerOrderId: custOrder.orderNumber })
      }
    }
    return order
  }

  async findWorkOrderById(id) {
    const workOrder = await WorkOrder.findByPk(id)
    if (!workOrder) throw new NotFoundError('Work Order')
    return workOrder
  }

  async updateWorkOrder(id, data) {
    const workOrder = await this.findWorkOrderById(id)
    await workOrder.update(data)
    return workOrder
  }

  async deleteWorkOrder(id) {
    const workOrder = await this.findWorkOrderById(id)
    await workOrder.destroy()
    return { id }
  }

  /* ─────────── SALE INVOICE ─────────── */

  async findAllSaleInvoices(query) {
    const { search, customerName, page = 1, limit = 50 } = query
    const where = {}
    if (search) {
      where[Op.or] = [
        { invoiceNumber: { [Op.iLike]: `%${search}%` } },
        { customerName: { [Op.iLike]: `%${search}%` } },
        { partNumberName: { [Op.iLike]: `%${search}%` } },
        { workOrderBatchNumber: { [Op.iLike]: `%${search}%` } },
      ]
    }
    if (customerName) where.customerName = { [Op.iLike]: `%${customerName}%` }
    const offset = (page - 1) * limit
    const { rows, count } = await SaleInvoice.findAndCountAll({ where, offset, limit: parseInt(limit), order: [['date', 'DESC']] })
    return { data: rows, total: count, page: parseInt(page), limit: parseInt(limit) }
  }

  async createSaleInvoice(data) {
    return SaleInvoice.create(data)
  }

  async findSaleInvoiceById(id) {
    const invoice = await SaleInvoice.findByPk(id)
    if (!invoice) throw new NotFoundError('Sale Invoice')
    return invoice
  }

  async updateSaleInvoice(id, data) {
    const invoice = await this.findSaleInvoiceById(id)
    await invoice.update(data)
    return invoice
  }

  async deleteSaleInvoice(id) {
    const invoice = await this.findSaleInvoiceById(id)
    await invoice.destroy()
    return { id }
  }
}

module.exports = { SalesService, salesService: new SalesService() }
