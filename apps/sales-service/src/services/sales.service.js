const { Op } = require('sequelize')
const { sequelize, SalesCustomer, Quotation, QuotationLine, CustomerOrder, CustomerOrderLine, WorkOrder, SaleInvoice, SaleInvoiceLine } = require('../models')
const { AppError, NotFoundError, signToken, emitEvent } = require('@aerospace/shared-utils')
const { salesServiceConfig } = require('@aerospace/config')

class SalesService {

  async triggerProductApproval(data) {
    const { partNumberName, revision, customerName, orderNumber } = data
    if (!partNumberName) return
    const raw = String(partNumberName).trim()
    let productNo, name
    if (raw.includes(' - ')) {
      const idx = raw.indexOf(' - ')
      productNo = raw.substring(0, idx).trim()
      name = raw.substring(idx + 3).trim()
    } else if (raw.includes('/')) {
      const [pn, ...rest] = raw.split('/')
      productNo = pn.trim()
      name = rest.join('/').trim()
    } else {
      productNo = raw
      name = raw
    }
    if (!productNo) return
    const cleanRevision = (revision || '').trim()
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
      const engPort = process.env.ENGINEERING_SERVICE_PORT || '4006'
      const searchRes = await fetch(`http://localhost:${engPort}/api/products?search=${encodeURIComponent(productNo)}&limit=50`, { headers })
      if (searchRes.ok) {
        const searchData = await searchRes.json()
        const existingProducts = (searchData.data || []).filter((p) => p.productNo === productNo)
        const revisionExists = existingProducts.some((p) => (p.revision || '').toLowerCase() === cleanRevision.toLowerCase())
        if (revisionExists) return
        const baseProduct = existingProducts[0]
        await fetch(`http://localhost:${engPort}/api/products`, {
          method: 'POST',
          headers,
          body: JSON.stringify({
            productNo,
            name: baseProduct ? baseProduct.name : name,
            revision: cleanRevision || undefined,
            drawingNo: baseProduct ? baseProduct.drawingNo : undefined,
            drawingRevision: baseProduct ? baseProduct.drawingRevision : undefined,
            approvalStatus: 'Pending',
            status: 'Active',
            sourceOrderNumber: orderNumber || '',
            sourceCustomer: customerName || '',
          }),
        })
      }
    } catch (error) {
      console.warn('Auto-create revision failed:', error.message)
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
    const customer = await SalesCustomer.create(data)
    return this.findCustomerById(customer.id)
  }

  async findCustomerById(id) {
    const customer = await SalesCustomer.findByPk(id)
    if (!customer) throw new NotFoundError('Customer')
    return customer
  }

  async updateCustomer(id, data) {
    const customer = await this.findCustomerById(id)
    await customer.update(data)
    return this.findCustomerById(id)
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
    const { rows, count } = await Quotation.findAndCountAll({ where, offset, limit: parseInt(limit), order: [['date', 'DESC']], include: ['lines'] })
    return { data: rows, total: count, page: parseInt(page), limit: parseInt(limit) }
  }

  async createQuotation(data) {
    const header = data.header || data
    const lines = data.lines || []
    const existing = await Quotation.findOne({ where: { quotationReference: header.quotationReference } })
    if (existing) throw new AppError(409, 'Quotation reference already exists')
    const quotation = await Quotation.create({
      ...header,
      partNumberName: header.partNumberName || (lines[0] ? lines[0].productNoName : undefined),
      revision: header.revision || (lines[0] ? lines[0].revision : undefined),
      quantity: header.quantity || (lines[0] ? lines[0].quantity : undefined),
      price: header.price || (lines[0] ? lines[0].price : undefined),
    })
    if (lines.length) {
      await QuotationLine.bulkCreate(lines.map((line) => ({ ...line, quotationId: quotation.id })))
    }
    for (const line of lines) {
      await this.triggerProductApproval({
        partNumberName: line.productNoName,
        revision: line.revision,
        customerName: header.customerName,
        orderNumber: header.quotationReference,
      })
    }
    const result = await this.findQuotationById(quotation.id)
    emitEvent('quotation.created', {
      quotationReference: result.quotationReference,
      customerName: result.customerName,
      partNumberName: result.partNumberName,
      quantity: result.quantity,
      price: result.price,
      leadTime: result.leadTime,
    })
    return result
  }

  async findQuotationById(id) {
    const quotation = await Quotation.findByPk(id, { include: ['lines'] })
    if (!quotation) throw new NotFoundError('Quotation')
    return quotation
  }

  async updateQuotation(id, data) {
    const quotation = await this.findQuotationById(id)
    const header = data.header || data
    const lines = data.lines
    await quotation.update({ ...header })
    if (Array.isArray(lines)) {
      await QuotationLine.destroy({ where: { quotationId: id } })
      await QuotationLine.bulkCreate(lines.map((line) => ({ ...line, quotationId: id })))
    }
    const firstLine = Array.isArray(lines) && lines.length ? lines[0] : quotation.lines?.[0]
    if (firstLine) {
      await quotation.update({
        partNumberName: header.partNumberName || firstLine.productNoName,
        revision: header.revision || firstLine.revision,
        quantity: header.quantity || firstLine.quantity,
        price: header.price || firstLine.price,
      })
    }
    return this.findQuotationById(id)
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
    const { rows, count } = await CustomerOrder.findAndCountAll({ where, offset, limit: parseInt(limit), order: [['date', 'DESC']], include: ['lines'] })
    return { data: rows, total: count, page: parseInt(page), limit: parseInt(limit) }
  }

  async createCustomerOrder(data) {
    const header = data.header || data
    const lines = data.lines || []
    const firstLine = lines[0]
    const order = await CustomerOrder.create({
      ...header,
      partNumberName: header.partNumberName || (firstLine ? firstLine.productNoName : undefined),
      revision: header.revision || (firstLine ? firstLine.revision : undefined),
      quantity: header.quantity || (firstLine ? firstLine.quantity : undefined),
      orderQuantity: header.orderQuantity || (firstLine ? firstLine.quantity : undefined),
      agreedQuantity: header.agreedQuantity || (firstLine ? firstLine.quantity : undefined),
    })
    if (lines.length) {
      await CustomerOrderLine.bulkCreate(lines.map((line) => ({ ...line, customerOrderId: order.id })))
    }
    for (const line of lines) {
      await this.triggerProductApproval({
        partNumberName: line.productNoName,
        revision: line.revision,
        customerName: header.customerName,
        orderNumber: header.orderNumber,
      })
    }
    const result = await this.findCustomerOrderById(order.id)
    emitEvent('customer_order.created', { orderId: order.id, orderNumber: order.orderNumber, customerName: order.customerName, partNumberName: order.partNumberName })
    return result
  }

  async findCustomerOrderById(id) {
    const order = await CustomerOrder.findByPk(id, { include: ['lines'] })
    if (!order) throw new NotFoundError('Customer Order')
    return order
  }

  async updateCustomerOrder(id, data) {
    const order = await this.findCustomerOrderById(id)
    const header = data.header || data
    const lines = data.lines
    await order.update({ ...header })
    if (Array.isArray(lines)) {
      await CustomerOrderLine.destroy({ where: { customerOrderId: id } })
      await CustomerOrderLine.bulkCreate(lines.map((line) => ({ ...line, customerOrderId: id })))
    }
    const firstLine = Array.isArray(lines) && lines.length ? lines[0] : order.lines?.[0]
    if (firstLine) {
      await order.update({
        partNumberName: header.partNumberName || firstLine.productNoName,
        revision: header.revision || firstLine.revision,
        quantity: header.quantity || firstLine.quantity,
        orderQuantity: header.orderQuantity || firstLine.quantity,
        agreedQuantity: header.agreedQuantity || firstLine.quantity,
      })
    }
    return this.findCustomerOrderById(id)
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

  async getCustomerOrderPendingQuantity(customerOrderRef, excludeWorkOrderId, productNoName) {
    const ref = String(customerOrderRef || '')
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(ref)
    const orderWhere = isUuid
      ? { [Op.or]: [{ id: ref }, { orderNumber: ref }] }
      : { orderNumber: ref }
    const custOrder = await CustomerOrder.findOne({
      where: orderWhere,
      include: ['lines'],
    })
    if (!custOrder) throw new NotFoundError('Customer Order')
    const lineQty = productNoName && custOrder.lines?.length
      ? custOrder.lines.find((line) => line.productNoName === productNoName)?.quantity
      : undefined
    const orderQty = parseFloat(lineQty ?? custOrder.orderQuantity ?? custOrder.quantity ?? 0)
    const where = { [Op.or]: [{ customerOrderId: custOrder.id }, { customerOrderId: custOrder.orderNumber }, { customerOrderNumber: custOrder.orderNumber }] }
    if (productNoName) where.partNumberName = productNoName
    if (excludeWorkOrderId) where.id = { [Op.ne]: excludeWorkOrderId }
    const allocated = await WorkOrder.sum('quantity', { where })
    return { custOrder, orderQty, allocated: parseFloat(allocated || 0), pending: orderQty - parseFloat(allocated || 0) }
  }

  async assertWorkOrderQuantity(customerOrderRef, quantity, excludeWorkOrderId, productNoName) {
    const { pending } = await this.getCustomerOrderPendingQuantity(customerOrderRef, excludeWorkOrderId, productNoName)
    if (!excludeWorkOrderId && pending <= 0) {
      throw new AppError(400, 'Order is fully allocated. Cannot create another work order.')
    }
    if (quantity != null && quantity > pending) {
      throw new AppError(400, `Quantity ${quantity} exceeds pending balance ${pending}. Split quantity cannot exceed the pending balance.`)
    }
  }

  _extractProductNo(partNumberName) {
    const raw = String(partNumberName || '').trim()
    if (!raw) return ''
    if (raw.includes(' - ')) return raw.substring(0, raw.indexOf(' - ')).trim()
    if (raw.includes('/')) return raw.split('/')[0].trim()
    return raw
  }

  async assertNoPendingEcn(partNumberName) {
    const productNo = this._extractProductNo(partNumberName)
    if (!productNo) return
    const [rows] = await sequelize.query(
      `SELECT ecn_no FROM engineering_change_notes
       WHERE deleted_at IS NULL
         AND LOWER(COALESCE(approval_status, 'Pending')) <> 'approved'
         AND (
           product_no ILIKE :productNo
           OR product_id = :productNo
           OR part_number ILIKE :productNo
         )
       ORDER BY created_at DESC
       LIMIT 1`,
      { replacements: { productNo } }
    )
    if (rows && rows.length > 0) {
      const ecnNo = rows[0].ecn_no || 'ECN'
      throw new AppError(409, `ECN is pending for product ${productNo} (${ecnNo}). Approve the ECN before creating a work order.`)
    }
  }

  async createWorkOrder(data) {
    await this.assertNoPendingEcn(data.partNumberName)
    await this.assertWorkOrderQuantity(data.customerOrderId, data.quantity, undefined, data.partNumberName)
    const order = await WorkOrder.create(data)
    if (data.customerOrderNumber) {
      const custOrder = await CustomerOrder.findOne({ where: { orderNumber: data.customerOrderNumber } })
      if (custOrder) {
        await order.update({ customerOrderId: custOrder.orderNumber })
      }
    }
    await this.triggerMaterialRequirements(order)
    emitEvent('work_order.created', { workOrderId: order.id, workOrderNumber: order.workOrderNumber, partNumberName: order.partNumberName, quantity: order.quantity })
    return order
  }

  async triggerMaterialRequirements(workOrder) {
    const { id: workOrderId, partNumberName, quantity, workOrderBatchNumber, workOrderDate } = workOrder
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
      const existingRes = await fetch(
        `http://localhost:${process.env.MATERIAL_SERVICE_PORT || '4004'}/api/material-requirements?workOrderId=${encodeURIComponent(workOrderId)}&limit=5`,
        { headers }
      )
      if (existingRes.ok) {
        const existing = await existingRes.json()
        if (Array.isArray(existing.data) && existing.data.length > 0) return
      }
      const bomRes = await fetch(`http://localhost:${process.env.ENGINEERING_SERVICE_PORT || '4006'}/api/boms?productPartNo=${encodeURIComponent(productNo.trim())}`, { headers })
      if (!bomRes.ok) return
      const { data: boms } = await bomRes.json()
      if (!Array.isArray(boms) || boms.length === 0) return
      const requirements = boms.map((bom) => ({
        workOrderId,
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
      const bulkRes = await fetch(`http://localhost:${process.env.MATERIAL_SERVICE_PORT || '4004'}/api/material-requirements/bulk`, {
        method: 'POST',
        headers,
        body: JSON.stringify(requirements),
      })
      if (!bulkRes.ok) {
        const body = await bulkRes.json().catch(() => ({}))
        if (bulkRes.status !== 409) console.warn('Material requirements bulk create failed:', body.message || bulkRes.status)
      }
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
    const productChanged = data.partNumberName != null && data.partNumberName !== workOrder.partNumberName
    if (productChanged) {
      await this.assertNoPendingEcn(data.partNumberName)
    }
    const quantityChanged = data.quantity != null && Number(data.quantity) !== Number(workOrder.quantity)
    if (quantityChanged) {
      await this.assertWorkOrderQuantity(data.customerOrderId || workOrder.customerOrderId, data.quantity, workOrder.id, data.partNumberName || workOrder.partNumberName)
    }
    await workOrder.update(data)
    return this.findWorkOrderById(id)
  }

  async deleteWorkOrder(id) {
    const workOrder = await this.findWorkOrderById(id)
    await workOrder.destroy()
    return { id }
  }

  /* ─────────── SALE INVOICE ─────────── */

  _round2(n) {
    return Math.round((Number(n) || 0) * 100) / 100
  }

  _computeInvoiceLine(line, index) {
    const qty = Number(line.quantity) || 0
    const unitPrice = this._round2(Number(line.unitPrice) || 0)
    const discountPercent = Math.min(100, Math.max(0, Number(line.discountPercent) || 0))
    const taxRate = Math.min(100, Math.max(0, Number(line.taxRate) || 0))
    const gross = qty * unitPrice
    const taxableAmount = this._round2(gross * (1 - discountPercent / 100))
    const taxAmount = this._round2((taxableAmount * taxRate) / 100)
    const lineTotal = this._round2(taxableAmount + taxAmount)
    const sequenceNo = Number(line.sequenceNo) || index + 1
    return {
      sequenceNo,
      description: String(line.description || '').trim(),
      hsnSac: line.hsnSac || null,
      unit: line.unit || null,
      quantity: qty,
      unitPrice,
      discountPercent,
      taxableAmount,
      taxRate,
      taxAmount,
      lineTotal,
    }
  }

  _invoiceTotals(header, computedLines) {
    const totalTaxable = this._round2(computedLines.reduce((s, l) => s + Number(l.taxableAmount), 0))
    const totalDiscount = this._round2(
      computedLines.reduce((s, l) => s + (Number(l.quantity) * Number(l.unitPrice) - Number(l.taxableAmount)), 0)
    )
    const totalQuantity = Math.round(computedLines.reduce((s, l) => s + Number(l.quantity), 0))
    const cgst = this._round2(header.cgst)
    const sgst = this._round2(header.sgst)
    const igst = this._round2(header.igst)
    const cess = this._round2(header.cess)
    const otherCharges = this._round2(header.otherCharges)
    const totalAmount = this._round2(totalTaxable + cgst + sgst + igst + cess + otherCharges)
    const taxMode = igst > 0 ? 'inter' : cgst > 0 || sgst > 0 ? 'intra' : header.taxMode || null
    return { totalTaxable, totalDiscount, totalQuantity, cgst, sgst, igst, cess, otherCharges, totalAmount, taxMode }
  }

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
    const { rows, count } = await SaleInvoice.findAndCountAll({
      where, offset, limit: parseInt(limit), order: [['date', 'DESC']], include: ['lines'],
    })
    return { data: rows, total: count, page: parseInt(page), limit: parseInt(limit) }
  }

  async createSaleInvoice(data) {
    const { lines, ...rest } = data
    const existing = await SaleInvoice.findOne({ where: { invoiceNumber: rest.invoiceNumber } })
    if (existing) throw new AppError(409, 'Invoice number already exists')
    const rawLines = Array.isArray(lines) ? lines : []
    const computedLines = rawLines
      .map((line, i) => this._computeInvoiceLine(line, i))
      .filter((l) => l.description)
    const totals = this._invoiceTotals(rest, computedLines)
    const invoice = await SaleInvoice.create({
      ...rest,
      ...totals,
      quantity: rest.quantity != null ? rest.quantity : totals.totalQuantity || null,
      amount: totals.totalAmount,
    })
    if (computedLines.length) {
      await SaleInvoiceLine.bulkCreate(computedLines.map((line) => ({ ...line, saleInvoiceId: invoice.id })))
    }
    emitEvent('sale_invoice.created', {
      invoiceId: invoice.id,
      invoiceNumber: invoice.invoiceNumber,
      customerName: invoice.customerName,
      totalAmount: invoice.totalAmount,
    })
    return this.findSaleInvoiceById(invoice.id)
  }

  async findSaleInvoiceById(id) {
    const invoice = await SaleInvoice.findByPk(id, { include: ['lines'] })
    if (!invoice) throw new NotFoundError('Sale Invoice')
    if (invoice.lines?.length) {
      invoice.lines.sort((a, b) => (a.sequenceNo || 0) - (b.sequenceNo || 0))
    }
    return invoice
  }

  async updateSaleInvoice(id, data) {
    const invoice = await this.findSaleInvoiceById(id)
    const { lines, ...rest } = data
    if (rest.invoiceNumber && rest.invoiceNumber !== invoice.invoiceNumber) {
      const existing = await SaleInvoice.findOne({ where: { invoiceNumber: rest.invoiceNumber } })
      if (existing) throw new AppError(409, 'Invoice number already exists')
    }
    let computedLines = null
    let totals = null
    if (Array.isArray(lines)) {
      computedLines = lines.map((line, i) => this._computeInvoiceLine(line, i)).filter((l) => l.description)
      totals = this._invoiceTotals({ ...invoice.toJSON(), ...rest }, computedLines)
    } else if (rest.cgst != null || rest.sgst != null || rest.igst != null) {
      totals = this._invoiceTotals({ ...invoice.toJSON(), ...rest }, invoice.lines || [])
    }
    await invoice.update(totals ? { ...rest, ...totals, amount: totals.totalAmount } : rest)
    if (Array.isArray(lines)) {
      await SaleInvoiceLine.destroy({ where: { saleInvoiceId: id } })
      if (computedLines.length) {
        await SaleInvoiceLine.bulkCreate(computedLines.map((line) => ({ ...line, saleInvoiceId: id })))
      }
    }
    return this.findSaleInvoiceById(id)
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
      Quotation.findAll({ where: dateWhere, include: ['lines'] }).then((rows) => ({
        quantity: rows.reduce((s, r) => s + (r.lines?.length ? r.lines.reduce((x, l) => x + (Number(l.quantity) || 0), 0) : Number(r.quantity) || 0), 0),
        amount: rows.reduce((s, r) => s + (r.lines?.length ? r.lines.reduce((x, l) => x + (Number(l.price) || 0), 0) : Number(r.price) || 0), 0),
      })),
      CustomerOrder.findAll({ where: dateWhere, include: ['lines'] }).then((rows) => ({
        quantity: rows.reduce((s, r) => s + (r.lines?.length ? r.lines.reduce((x, l) => x + (Number(l.quantity) || 0), 0) : Number(r.quantity) || 0), 0),
        amount: rows.reduce((s, r) => s + (Number(r.price) || 0) * (r.lines?.length ? r.lines.reduce((x, l) => x + (Number(l.quantity) || 0), 0) : Number(r.quantity) || 0), 0),
      })),
      WorkOrder.findAll({ where: dateWhere, attributes: [[sequelize.fn('SUM', sequelize.fn('COALESCE', sequelize.col('quantity'), 0)), 'quantity']], raw: true }),
      SaleInvoice.findAll({ where: dateWhere, attributes: [[sequelize.fn('SUM', sequelize.fn('COALESCE', sequelize.col('amount'), 0)), 'amount']], raw: true }),
    ])

    return {
      customers: { total: customerCount },
      quotations: { total: quotationRows.reduce((s, r) => s + Number(r.count), 0), byMonth: quotationRows, totalQuantity: Number(quoteTotals?.quantity) || 0, totalAmount: Number(quoteTotals?.amount) || 0 },
      customerOrders: { total: orderRows.reduce((s, r) => s + Number(r.count), 0), byMonth: orderRows, totalQuantity: Number(orderTotals?.quantity) || 0, totalAmount: Number(orderTotals?.amount) || 0, invoicedAmount: Number(invoiceTotals[0]?.amount) || 0 },
      workOrders: { total: workOrderRows.reduce((s, r) => s + Number(r.count), 0), byMonth: workOrderRows, totalQuantity: Number(workTotals[0]?.quantity) || 0 },
      saleInvoices: { total: invoiceRows.reduce((s, r) => s + Number(r.count), 0), byMonth: invoiceRows, totalAmount: Number(invoiceTotals[0]?.amount) || 0 },
    }
  }
}

module.exports = { SalesService, salesService: new SalesService() }
