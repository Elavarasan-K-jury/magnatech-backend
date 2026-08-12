const { Op } = require('sequelize')
const { sequelize, SalesCustomer, Quotation, CustomerOrder, WorkOrder, SaleInvoice } = require('../models')
const { AppError, NotFoundError, signToken } = require('@aerospace/shared-utils')
const { salesServiceConfig } = require('@aerospace/config')

class SalesService {

  async triggerProductApproval(data) {
    const { partNumberName, revision, customerName } = data
    if (!partNumberName) return
    const [productNo, ...rest] = String(partNumberName).split('/')
    const name = rest.join('/').trim() || productNo.trim()
    if (!productNo || !productNo.trim()) return
    try {
      const token = signToken(
        { id: 'system', email: 'system@internal', roleSlug: 'admin', permissions: ['ENGINEERING_PRODUCT_CREATE'] },
        salesServiceConfig.jwt.secret,
        '5m'
      )
      await fetch(`http://localhost:${process.env.ENGINEERING_SERVICE_PORT || '4006'}/api/products`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          productNo: productNo.trim(),
          name,
          revision: revision || '',
          sourceOrderNumber: data.orderNumber || '',
          sourceCustomer: customerName || '',
          approvalStatus: 'Pending',
        }),
      })
    } catch (error) {
      console.warn('Trigger product approval failed:', error.message)
    }
  }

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
    const order = await CustomerOrder.create(data)
    await this.triggerProductApproval(data)
    return order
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

  async getCustomerOrderPendingQuantity(customerOrderRef, excludeWorkOrderId) {
    const custOrder = await CustomerOrder.findOne({
      where: { [Op.or]: [{ id: customerOrderRef }, { orderNumber: customerOrderRef }] },
    })
    if (!custOrder) throw new NotFoundError('Customer Order')
    const orderQty = parseFloat(custOrder.orderQuantity ?? custOrder.quantity ?? 0)
    const where = { [Op.or]: [{ customerOrderId: custOrder.id }, { customerOrderId: custOrder.orderNumber }, { customerOrderNumber: custOrder.orderNumber }] }
    if (excludeWorkOrderId) where.id = { [Op.ne]: excludeWorkOrderId }
    const allocated = await WorkOrder.sum('quantity', { where })
    return { custOrder, orderQty, allocated: parseFloat(allocated || 0), pending: orderQty - parseFloat(allocated || 0) }
  }

  async assertWorkOrderQuantity(customerOrderRef, quantity, excludeWorkOrderId) {
    const { pending } = await this.getCustomerOrderPendingQuantity(customerOrderRef, excludeWorkOrderId)
    if (!excludeWorkOrderId && pending <= 0) {
      throw new AppError(400, 'Order is fully allocated. Cannot create another work order.')
    }
    if (quantity != null && quantity > pending) {
      throw new AppError(400, `Quantity ${quantity} exceeds pending balance ${pending}. Split quantity cannot exceed the pending balance.`)
    }
  }

  async createWorkOrder(data) {
    await this.assertWorkOrderQuantity(data.customerOrderId, data.quantity)
    const order = await WorkOrder.create(data)
    if (data.customerOrderNumber) {
      const custOrder = await CustomerOrder.findOne({ where: { orderNumber: data.customerOrderNumber } })
      if (custOrder) {
        await order.update({ customerOrderId: custOrder.orderNumber })
      }
    }
    await this.triggerMaterialRequirements(order)
    return order
  }

  async triggerMaterialRequirements(workOrder) {
    const { partNumberName, quantity, workOrderBatchNumber, workOrderDate } = workOrder
    if (!partNumberName || !quantity) return
    const [productNo] = String(partNumberName).split('/')
    if (!productNo || !productNo.trim()) return
    try {
      const token = signToken(
        { id: 'system', email: 'system@internal', roleSlug: 'admin', permissions: ['ALL_ACCESS'] },
        salesServiceConfig.jwt.secret,
        '5m'
      )
      const headers = {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      }
      const bomRes = await fetch(`http://localhost:${process.env.ENGINEERING_SERVICE_PORT || '4006'}/api/boms?productPartNo=${encodeURIComponent(productNo.trim())}`, { headers })
      if (!bomRes.ok) return
      const { data: boms } = await bomRes.json()
      if (!Array.isArray(boms) || boms.length === 0) return
      const requirements = boms.map((bom) => ({
        workOrderId: workOrder.id,
        workOrderBatchNumber: workOrderBatchNumber || '',
        workOrderDate: workOrderDate || workOrder.date || null,
        productPartNo: productNo.trim(),
        productPartName: partNumberName,
        componentPartNo: bom.componentPartNo || '',
        componentPartName: bom.componentPartName || '',
        unit: bom.unit || '',
        quantityRequired: parseFloat(bom.quantityRequired) || 0,
        quantityTotal: (parseFloat(bom.quantityRequired) || 0) * (parseFloat(quantity) || 0),
        issuedQuantity: 0,
        status: 'Open',
      }))
      await fetch(`http://localhost:${process.env.MATERIAL_SERVICE_PORT || '4004'}/api/material-requirements/bulk`, {
        method: 'POST',
        headers,
        body: JSON.stringify(requirements),
      })
    } catch (error) {
      console.warn('Trigger material requirements failed:', error.message)
    }
  }

  async findWorkOrderById(id) {
    const workOrder = await WorkOrder.findByPk(id)
    if (!workOrder) throw new NotFoundError('Work Order')
    return workOrder
  }

  async updateWorkOrder(id, data) {
    const workOrder = await this.findWorkOrderById(id)
    if (data.quantity != null) {
      await this.assertWorkOrderQuantity(data.customerOrderId || workOrder.customerOrderId, data.quantity, workOrder.id)
    }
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

  async getStats(query) {
    const { from, to } = query
    const dateWhere = {}
    if (from || to) {
      dateWhere.createdAt = {}
      if (from) dateWhere.createdAt[Op.gte] = new Date(from)
      if (to) dateWhere.createdAt[Op.lte] = new Date(new Date(to).getTime() + 24 * 60 * 60 * 1000 - 1)
    }

    const monthGroup = (field) => [
      [sequelize.fn('date_trunc', 'month', sequelize.col(field)), 'month'],
      [sequelize.fn('COUNT', sequelize.col('id')), 'count'],
    ]

    const [customerCount, quotationRows, orderRows, workOrderRows, invoiceRows, quoteTotals, orderTotals, workTotals, invoiceTotals] = await Promise.all([
      SalesCustomer.count({ where: dateWhere }),
      Quotation.findAll({ where: dateWhere, attributes: monthGroup('date'), group: [sequelize.fn('date_trunc', 'month', sequelize.col('date'))], raw: true }),
      CustomerOrder.findAll({ where: dateWhere, attributes: monthGroup('date'), group: [sequelize.fn('date_trunc', 'month', sequelize.col('date'))], raw: true }),
      WorkOrder.findAll({ where: dateWhere, attributes: monthGroup('work_order_date'), group: [sequelize.fn('date_trunc', 'month', sequelize.col('work_order_date'))], raw: true }),
      SaleInvoice.findAll({ where: dateWhere, attributes: monthGroup('date'), group: [sequelize.fn('date_trunc', 'month', sequelize.col('date'))], raw: true }),
      Quotation.findAll({ where: dateWhere, attributes: [[sequelize.fn('SUM', sequelize.fn('COALESCE', sequelize.col('quantity'), 0)), 'quantity'], [sequelize.fn('SUM', sequelize.fn('COALESCE', sequelize.col('price'), 0)), 'amount']], raw: true }),
      CustomerOrder.findAll({ where: dateWhere, attributes: [[sequelize.fn('SUM', sequelize.fn('COALESCE', sequelize.col('quantity'), 0)), 'quantity'], [sequelize.fn('SUM', sequelize.fn('COALESCE', sequelize.col('price'), 0)), 'amount']], raw: true }),
      WorkOrder.findAll({ where: dateWhere, attributes: [[sequelize.fn('SUM', sequelize.fn('COALESCE', sequelize.col('quantity'), 0)), 'quantity']], raw: true }),
      SaleInvoice.findAll({ where: dateWhere, attributes: [[sequelize.fn('SUM', sequelize.fn('COALESCE', sequelize.col('amount'), 0)), 'amount']], raw: true }),
    ])

    return {
      customers: { total: customerCount },
      quotations: { total: quotationRows.reduce((s, r) => s + Number(r.count), 0), byMonth: quotationRows, totalQuantity: Number(quoteTotals[0]?.quantity) || 0, totalAmount: Number(quoteTotals[0]?.amount) || 0 },
      customerOrders: { total: orderRows.reduce((s, r) => s + Number(r.count), 0), byMonth: orderRows, totalQuantity: Number(orderTotals[0]?.quantity) || 0, totalAmount: Number(orderTotals[0]?.amount) || 0, invoicedAmount: Number(invoiceTotals[0]?.amount) || 0 },
      workOrders: { total: workOrderRows.reduce((s, r) => s + Number(r.count), 0), byMonth: workOrderRows, totalQuantity: Number(workTotals[0]?.quantity) || 0 },
      saleInvoices: { total: invoiceRows.reduce((s, r) => s + Number(r.count), 0), byMonth: invoiceRows, totalAmount: Number(invoiceTotals[0]?.amount) || 0 },
    }
  }
}

module.exports = { SalesService, salesService: new SalesService() }
