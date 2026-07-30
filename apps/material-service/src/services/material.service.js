const { Op } = require('sequelize')
const {
  Customer, Supplier, MaterialInward, MaterialInwardLine,
  Batch, BatchEvent, DeliveryChallan, DeliveryChallanLine,
  PurchaseOrder, PurchaseOrderLine, PurchaseOrderTerm, PurchaseOrderTermSelection,
  StockRegister, MaterialIssue, RejectionReturn,
  sequelize,
} = require('../models')
const { AppError, NotFoundError } = require('@aerospace/shared-utils')

class MaterialService {

  /* ─────────── ORDER REGISTER ─────────── */

  async findAllOrders(query) {
    const { search, customerId, status, startDate, endDate, page = 1, limit = 50 } = query
    const where = {}
    if (search) { where[Op.or] = [{ orderNumber: { [Op.iLike]: `%${search}%` } }, { description: { [Op.iLike]: `%${search}%` } }] }
    if (customerId) where.customerId = customerId
    if (status) where.status = status
    if (startDate || endDate) {
      where.expectedDate = {}
      if (startDate) where.expectedDate[Op.gte] = startDate
      if (endDate) where.expectedDate[Op.lte] = endDate
    }
    const offset = (page - 1) * limit
    const { rows, count } = await OrderRegister.findAndCountAll({ where, offset, limit: parseInt(limit), order: [['createdAt', 'DESC']] })
    return { data: rows, total: count, page: parseInt(page), limit: parseInt(limit) }
  }

  async createOrder(data) {
    const order = await OrderRegister.create(data)
    return order
  }

  async findOrderById(id) {
    const order = await OrderRegister.findByPk(id)
    if (!order) throw new NotFoundError('Order')
    return order
  }

  async updateOrder(id, data) {
    const order = await this.findOrderById(id)
    if (order.status === 'closed' || order.status === 'cancelled') throw new AppError(400, 'Cannot update a closed or cancelled order')
    await order.update(data)
    return order
  }

  async cancelOrder(id) {
    const order = await this.findOrderById(id)
    await order.update({ status: 'cancelled' })
    return order
  }

  async closeOrder(id) {
    const order = await this.findOrderById(id)
    await order.update({ status: 'closed' })
    return order
  }

  async deleteOrder(id) {
    const order = await this.findOrderById(id)
    await order.destroy()
    return { id }
  }

  /* ─────────── CUSTOMER ─────────── */

  async findAllCustomers(query) {
    const { search, page = 1, limit = 50 } = query
    const where = {}
    if (search) { where[Op.or] = [{ name: { [Op.iLike]: `%${search}%` } }, { code: { [Op.iLike]: `%${search}%` } }] }
    const offset = (page - 1) * limit
    const { rows, count } = await Customer.findAndCountAll({ where, offset, limit: parseInt(limit), order: [['name', 'ASC']] })
    return { data: rows, total: count, page: parseInt(page), limit: parseInt(limit) }
  }

  async findCustomerById(id) {
    const customer = await Customer.findByPk(id)
    if (!customer) throw new NotFoundError('Customer')
    return customer
  }

  /* ─────────── MATERIAL INWARD ─────────── */

  async findAllMaterialInward(query) {
    const { search, customerId, status, page = 1, limit = 50 } = query
    const where = {}
    if (search) { where[Op.or] = [{ challanNo: { [Op.iLike]: `%${search}%` } }] }
    if (customerId) where.customerId = customerId
    if (status === 'open') where.status = 'open'
    if (status === 'closed') where.status = 'closed'
    if (status === 'all') {}
    const offset = (page - 1) * limit
    const { rows, count } = await MaterialInward.findAndCountAll({
      where, offset, limit: parseInt(limit), order: [['createdAt', 'DESC']],
      include: [{ association: 'lines' }, { association: 'customer', attributes: ['id', 'name', 'code'] }],
    })
    return { data: rows, total: count, page: parseInt(page), limit: parseInt(limit) }
  }

  async createMaterialInward(data) {
    const { lines, ...header } = data
    const result = await sequelize.transaction(async (tx) => {
      const inward = await MaterialInward.create(header, { transaction: tx })
      if (lines && lines.length) {
        const lineData = lines.map((l) => ({ ...l, materialInwardId: inward.id }))
        await MaterialInwardLine.bulkCreate(lineData, { transaction: tx })
      }
      return MaterialInward.findByPk(inward.id, { transaction: tx, include: [{ association: 'lines' }] })
    })
    return result
  }

  async findMaterialInwardById(id) {
    const record = await MaterialInward.findByPk(id, { include: [{ association: 'lines' }, { association: 'customer' }] })
    if (!record) throw new NotFoundError('Material Inward')
    return record
  }

  async updateMaterialInward(id, data) {
    const { lines, ...header } = data
    const record = await this.findMaterialInwardById(id)
    if (record.status === 'closed') throw new AppError(400, 'Cannot update a closed challan')
    await sequelize.transaction(async (tx) => {
      await record.update(header, { transaction: tx })
      if (lines && lines.length) {
        await MaterialInwardLine.destroy({ where: { materialInwardId: id }, transaction: tx })
        const lineData = lines.map((l) => ({ ...l, materialInwardId: id }))
        await MaterialInwardLine.bulkCreate(lineData, { transaction: tx })
      }
    })
    return this.findMaterialInwardById(id)
  }

  async closeMaterialInward(id) {
    const record = await this.findMaterialInwardById(id)
    await record.update({ status: 'closed' })
    return record
  }

  async deleteMaterialInward(id) {
    const record = await this.findMaterialInwardById(id)
    await record.destroy()
    return { id }
  }

  /* ─────────── BATCH MANAGEMENT ─────────── */

  async findAllBatches(query) {
    const { search, customerId, status, partNumber, page = 1, limit = 50 } = query
    const where = {}
    if (search) { where[Op.or] = [{ batchNumber: { [Op.iLike]: `%${search}%` } }, { description: { [Op.iLike]: `%${search}%` } }] }
    if (status) where.status = status
    if (partNumber) {
      where[Op.or] = [{ batchNumber: { [Op.iLike]: `%${partNumber}%` } }, { description: { [Op.iLike]: `%${partNumber}%` } }]
    }
    const offset = (page - 1) * limit
    const include = [{ association: 'materialInwardLine' }, { association: 'childBatches' }]
    const { rows, count } = await Batch.findAndCountAll({
      where: { ...where, parentBatchId: null }, offset, limit: parseInt(limit),
      order: [['createdAt', 'DESC']], include,
    })
    return { data: rows, total: count, page: parseInt(page), limit: parseInt(limit) }
  }

  async createBatch(data) {
    const batch = await Batch.create(data)
    await BatchEvent.create({ batchId: batch.id, eventType: 'created', description: `Batch ${batch.batchNumber} created` })
    return batch
  }

  async findBatchById(id) {
    const batch = await Batch.findByPk(id, {
      include: [
        { association: 'materialInwardLine' },
        { association: 'parentBatch' },
        { association: 'childBatches' },
        { association: 'events', order: [['createdAt', 'DESC']] },
      ],
    })
    if (!batch) throw new NotFoundError('Batch')
    return batch
  }

  async updateBatch(id, data) {
    const batch = await this.findBatchById(id)
    if (batch.status === 'closed') throw new AppError(400, 'Cannot update a closed batch')
    await batch.update(data)
    return batch
  }

  async splitBatch(id, data) {
    const { childBatchNumber, childQuantity, description, remarks } = data
    const parent = await this.findBatchById(id)
    if (parent.status === 'closed') throw new AppError(400, 'Cannot split a closed batch')
    if (parseFloat(parent.quantity) < childQuantity) throw new AppError(400, 'Child quantity exceeds parent quantity')
    const result = await sequelize.transaction(async (tx) => {
      const parentQty = parseFloat(parent.quantity) - childQuantity
      await parent.update({ quantity: parentQty }, { transaction: tx })
      const child = await Batch.create({
        batchNumber: childBatchNumber, parentBatchId: parent.id,
        materialInwardLineId: parent.materialInwardLineId,
        quantity: childQuantity, unit: parent.unit,
        alloyType: parent.alloyType, heatNumber: parent.heatNumber,
        description: description || parent.description, remarks,
        status: 'open',
      }, { transaction: tx })
      await BatchEvent.create({ batchId: parent.id, eventType: 'split', description: `Split ${childQuantity} into ${childBatchNumber}` }, { transaction: tx })
      await BatchEvent.create({ batchId: child.id, eventType: 'created', description: `Created from split of ${parent.batchNumber}` }, { transaction: tx })
      return child
    })
    return { parentId: id, childBatch: result }
  }

  async closeBatch(id) {
    const batch = await this.findBatchById(id)
    await batch.update({ status: 'closed' })
    await BatchEvent.create({ batchId: id, eventType: 'closed', description: `Batch ${batch.batchNumber} closed` })
    return batch
  }

  async deleteBatch(id) {
    const batch = await this.findBatchById(id)
    await batch.destroy()
    return { id }
  }

  /* ─────────── BATCH TRACEABILITY ─────────── */

  async searchBatchTraceability(query) {
    const { search, batchNumber, heatCode, alloyType, page = 1, limit = 50 } = query
    const where = {}
    if (search) {
      where[Op.or] = [
        { batchNumber: { [Op.iLike]: `%${search}%` } },
        { heatNumber: { [Op.iLike]: `%${search}%` } },
        { description: { [Op.iLike]: `%${search}%` } },
      ]
    }
    if (batchNumber) where.batchNumber = { [Op.iLike]: `%${batchNumber}%` }
    if (heatCode) where.heatNumber = { [Op.iLike]: `%${heatCode}%` }
    if (alloyType) where.alloyType = { [Op.iLike]: `%${alloyType}%` }
    const offset = (page - 1) * limit
    const { rows, count } = await Batch.findAndCountAll({
      where, offset, limit: parseInt(limit), order: [['createdAt', 'DESC']],
      include: [
        { association: 'materialInwardLine' },
        { association: 'parentBatch' },
        { association: 'childBatches' },
        { association: 'events', order: [['createdAt', 'DESC']] },
      ],
    })
    return { data: rows, total: count, page: parseInt(page), limit: parseInt(limit) }
  }

  async findBatchTraceabilityById(id) {
    return this.findBatchById(id)
  }

  /* ─────────── DELIVERY CHALLAN ─────────── */

  async findAllDeliveryChallans(query) {
    const { search, direction, status, customerId, supplierId, startDate, endDate, page = 1, limit = 50 } = query
    const where = {}
    if (search) where.dcNumber = { [Op.iLike]: `%${search}%` }
    if (direction) where.direction = direction
    if (status) where.status = status
    if (customerId) where.customerId = customerId
    if (supplierId) where.supplierId = supplierId
    if (startDate || endDate) {
      where.dcDate = {}
      if (startDate) where.dcDate[Op.gte] = startDate
      if (endDate) where.dcDate[Op.lte] = endDate
    }
    const offset = (page - 1) * limit
    const { rows, count } = await DeliveryChallan.findAndCountAll({
      where, offset, limit: parseInt(limit), order: [['createdAt', 'DESC']],
      include: [{ association: 'lines' }, { association: 'customer' }, { association: 'supplier' }],
    })
    return { data: rows, total: count, page: parseInt(page), limit: parseInt(limit) }
  }

  async createDeliveryChallan(data) {
    const { lines, ...header } = data
    const result = await sequelize.transaction(async (tx) => {
      const dc = await DeliveryChallan.create(header, { transaction: tx })
      if (lines && lines.length) {
        const lineData = lines.map((l) => ({ ...l, deliveryChallanId: dc.id }))
        await DeliveryChallanLine.bulkCreate(lineData, { transaction: tx })
        for (const line of lines) {
          if (line.sourceChallanLineId) {
            const srcLine = await MaterialInwardLine.findByPk(line.sourceChallanLineId, { transaction: tx })
            if (srcLine) {
              const dispatched = parseFloat(srcLine.qtyAlreadyDispatched || 0) + parseFloat(line.quantity)
              await srcLine.update({ qtyAlreadyDispatched: dispatched }, { transaction: tx })
            }
          }
        }
      }
      return DeliveryChallan.findByPk(dc.id, { transaction: tx, include: [{ association: 'lines' }] })
    })
    return result
  }

  async findDeliveryChallanById(id) {
    const dc = await DeliveryChallan.findByPk(id, {
      include: [{ association: 'lines' }, { association: 'customer' }, { association: 'supplier' }],
    })
    if (!dc) throw new NotFoundError('Delivery Challan')
    return dc
  }

  async updateDeliveryChallan(id, data) {
    const { lines, ...header } = data
    const dc = await this.findDeliveryChallanById(id)
    if (dc.status === 'closed') throw new AppError(400, 'Cannot update a closed DC')
    await sequelize.transaction(async (tx) => {
      await dc.update(header, { transaction: tx })
      if (lines && lines.length) {
        await DeliveryChallanLine.destroy({ where: { deliveryChallanId: id }, transaction: tx })
        const lineData = lines.map((l) => ({ ...l, deliveryChallanId: id }))
        await DeliveryChallanLine.bulkCreate(lineData, { transaction: tx })
      }
    })
    return this.findDeliveryChallanById(id)
  }

  async closeDeliveryChallan(id) {
    const dc = await this.findDeliveryChallanById(id)
    await dc.update({ status: 'closed' })
    return dc
  }

  async matchDeliveryChallanToPO(id, data) {
    const dc = await this.findDeliveryChallanById(id)
    const { purchaseOrderId } = data
    const po = await PurchaseOrder.findByPk(purchaseOrderId)
    if (!po) throw new NotFoundError('Purchase Order')
    await dc.update({ status: 'matched' })
    return dc
  }

  async deleteDeliveryChallan(id) {
    const dc = await this.findDeliveryChallanById(id)
    await dc.destroy()
    return { id }
  }

  /* ─────────── DISPATCH DETAILS ─────────── */

  async findDispatchDetails(query) {
    const { search, customerId, supplierId, drawingNo, startDate, endDate, page = 1, limit = 50 } = query
    const dcWhere = {}
    if (customerId) dcWhere.customerId = customerId
    if (supplierId) dcWhere.supplierId = supplierId
    if (startDate || endDate) {
      dcWhere.dcDate = {}
      if (startDate) dcWhere.dcDate[Op.gte] = startDate
      if (endDate) dcWhere.dcDate[Op.lte] = endDate
    }
    const { rows, count } = await DeliveryChallan.findAndCountAll({
      where: dcWhere, limit: parseInt(limit), offset: (page - 1) * limit,
      order: [['dcDate', 'DESC']],
      include: [
        { association: 'lines' },
        { association: 'customer', attributes: ['id', 'name'] },
        { association: 'supplier', attributes: ['id', 'name'] },
      ],
    })
    const flat = []
    for (const dc of rows) {
      for (const line of dc.lines || []) {
        flat.push({
          dcId: dc.id, dcNumber: dc.dcNumber, dcDate: dc.dcDate,
          direction: dc.direction, status: dc.status,
          customerName: dc.customer?.name, supplierName: dc.supplier?.name,
          description: line.description, quantity: line.quantity,
          remarks: line.remarks,
        })
      }
    }
    return { data: flat, total: count, page: parseInt(page), limit: parseInt(limit) }
  }

  /* ─────────── CLOSED CHALLAN DETAILS ─────────── */

  async findClosedChallanDetails(query) {
    const { challanNo, customerId, page = 1, limit = 50 } = query
    const where = { status: 'closed' }
    if (challanNo) where.challanNo = { [Op.iLike]: `%${challanNo}%` }
    if (customerId) where.customerId = customerId
    const offset = (page - 1) * limit
    const { rows, count } = await MaterialInward.findAndCountAll({
      where, offset, limit: parseInt(limit), order: [['challanDate', 'DESC']],
      include: [{ association: 'customer', attributes: ['id', 'name', 'code'] }],
    })
    const data = []
    for (const inward of rows) {
      const dcs = await DeliveryChallanLine.findAll({
        where: { sourceChallanLineId: { [Op.in]: (await MaterialInwardLine.findAll({ where: { materialInwardId: inward.id }, attributes: ['id'] })).map(l => l.id) } },
        include: [{ association: 'deliveryChallan', attributes: ['dcNumber', 'dcDate'] }],
      })
      const totalDispatched = dcs.reduce((s, l) => s + parseFloat(l.quantity || 0), 0)
      data.push({
        challanNo: inward.challanNo, challanDate: inward.challanDate,
        customer: inward.customer,
        dcDetails: dcs.map(d => ({ dcNumber: d.deliveryChallan?.dcNumber, dcDate: d.deliveryChallan?.dcDate, quantity: d.quantity })),
        totalDispatched,
      })
    }
    return { data, total: count, page: parseInt(page), limit: parseInt(limit) }
  }

  /* ─────────── PURCHASE ORDERS ─────────── */

  async findAllPurchaseOrders(query) {
    const { search, supplierId, status, startDate, endDate, page = 1, limit = 50 } = query
    const where = {}
    if (search) where.poNumber = { [Op.iLike]: `%${search}%` }
    if (supplierId) where.supplierId = supplierId
    if (status) where.status = status
    if (startDate || endDate) {
      where.poDate = {}
      if (startDate) where.poDate[Op.gte] = startDate
      if (endDate) where.poDate[Op.lte] = endDate
    }
    const offset = (page - 1) * limit
    const { rows, count } = await PurchaseOrder.findAndCountAll({
      where, offset, limit: parseInt(limit), order: [['createdAt', 'DESC']],
      include: [{ association: 'supplier', attributes: ['id', 'name', 'code'] }, { association: 'lines' }],
    })
    return { data: rows, total: count, page: parseInt(page), limit: parseInt(limit) }
  }

  async createPurchaseOrder(data) {
    const { items, termIds, ...header } = data
    const result = await sequelize.transaction(async (tx) => {
      if (termIds && termIds.length) {
        const validTerms = await PurchaseOrderTerm.findAll({ where: { id: { [Op.in]: termIds } }, transaction: tx })
        if (validTerms.length !== termIds.length) throw new AppError(400, 'Invalid term IDs')
      }
      const po = await PurchaseOrder.create(header, { transaction: tx })
      if (items && items.length) {
        const lineData = items.map((l) => ({ ...l, purchaseOrderId: po.id }))
        await PurchaseOrderLine.bulkCreate(lineData, { transaction: tx })
      }
      if (termIds && termIds.length) {
        const selections = termIds.map((termId) => ({ purchaseOrderId: po.id, termId, isChecked: true }))
        await PurchaseOrderTermSelection.bulkCreate(selections, { transaction: tx })
      }
      return PurchaseOrder.findByPk(po.id, { transaction: tx, include: [{ association: 'lines' }, { association: 'termSelections' }] })
    })
    return result
  }

  async findPurchaseOrderById(id) {
    const po = await PurchaseOrder.findByPk(id, {
      include: [
        { association: 'supplier', attributes: ['id', 'name', 'code'] },
        { association: 'lines' },
        { association: 'termSelections', include: [{ association: 'term' }] },
      ],
    })
    if (!po) throw new NotFoundError('Purchase Order')
    return po
  }

  async updatePurchaseOrder(id, data) {
    const { items, termIds, ...header } = data
    const po = await this.findPurchaseOrderById(id)
    if (po.status !== 'draft') throw new AppError(400, 'Only draft POs can be edited')
    await sequelize.transaction(async (tx) => {
      await po.update(header, { transaction: tx })
      if (items) {
        await PurchaseOrderLine.destroy({ where: { purchaseOrderId: id }, transaction: tx })
        const lineData = items.map((l) => ({ ...l, purchaseOrderId: id }))
        await PurchaseOrderLine.bulkCreate(lineData, { transaction: tx })
      }
      if (termIds) {
        await PurchaseOrderTermSelection.destroy({ where: { purchaseOrderId: id }, transaction: tx })
        const selections = termIds.map((termId) => ({ purchaseOrderId: id, termId, isChecked: true }))
        await PurchaseOrderTermSelection.bulkCreate(selections, { transaction: tx })
      }
    })
    return this.findPurchaseOrderById(id)
  }

  async approvePurchaseOrder(id) {
    const po = await this.findPurchaseOrderById(id)
    if (po.status !== 'draft') throw new AppError(400, 'Only draft POs can be approved')
    await po.update({ status: 'approved' })
    return po
  }

  async amendPurchaseOrder(id, data) {
    const po = await this.findPurchaseOrderById(id)
    if (po.status !== 'approved') throw new AppError(400, 'Only approved POs can be amended')
    const revision = (po.revision || 1) + 1
    await po.update({ ...data, status: 'approved', revision })
    return this.findPurchaseOrderById(po.id)
  }

  async trackPurchaseOrder(id) {
    return this.findPurchaseOrderById(id)
  }

  async deletePurchaseOrder(id) {
    const po = await this.findPurchaseOrderById(id)
    if (po.status !== 'draft') throw new AppError(400, 'Only draft POs can be deleted')
    await po.destroy()
    return { id }
  }

  /* ─────────── PO TERMS (Admin) ─────────── */

  async findAllPOTerms() {
    const terms = await PurchaseOrderTerm.findAll({ where: { isActive: true }, order: [['text', 'ASC']] })
    return { data: terms }
  }

  async createPOTerm(data) {
    const term = await PurchaseOrderTerm.create(data)
    return term
  }

  async updatePOTerm(id, data) {
    const term = await PurchaseOrderTerm.findByPk(id)
    if (!term) throw new NotFoundError('PO Term')
    await term.update(data)
    return term
  }

  /* ─────────── VENDORS ─────────── */

  async findAllVendors(query) {
    const { search, page = 1, limit = 50 } = query
    const where = {}
    if (search) { where[Op.or] = [{ name: { [Op.iLike]: `%${search}%` } }, { code: { [Op.iLike]: `%${search}%` } }] }
    const offset = (page - 1) * limit
    const { rows, count } = await Supplier.findAndCountAll({ where, offset, limit: parseInt(limit), order: [['name', 'ASC']] })
    return { data: rows, total: count, page: parseInt(page), limit: parseInt(limit) }
  }

  async createVendor(data) {
    return Supplier.create(data)
  }

  async findVendorById(id) {
    const vendor = await Supplier.findByPk(id)
    if (!vendor) throw new NotFoundError('Vendor')
    return vendor
  }

  async updateVendor(id, data) {
    const vendor = await this.findVendorById(id)
    await vendor.update(data)
    return vendor
  }

  async deleteVendor(id) {
    const vendor = await this.findVendorById(id)
    await vendor.destroy()
    return { id }
  }

  /* ─────────── QUARANTINE REVIEW ─────────── */

  async findAllQuarantineReviews(query) {
    const { page = 1, limit = 50 } = query
    const offset = (page - 1) * limit
    const { rows, count } = await MaterialInwardLine.findAndCountAll({
      where: { [Op.and]: [
        sequelize.where(sequelize.col('MaterialInward.status'), 'open'),
        sequelize.literal("EXISTS (SELECT 1 FROM batches WHERE batches.material_inward_line_id = material_inward_lines.id AND batches.status = 'open')"),
      ] },
      offset, limit: parseInt(limit),
      include: [{ association: 'materialInward', attributes: ['id', 'challanNo', 'challanDate'] }, { association: 'batches' }],
    })
    return { data: rows, total: count, page: parseInt(page), limit: parseInt(limit) }
  }

  async findQuarantineReviewById(id) {
    const line = await MaterialInwardLine.findByPk(id, { include: [{ association: 'materialInward' }, { association: 'batches' }] })
    if (!line) throw new NotFoundError('Material Inward Line')
    return line
  }

  async releaseQuarantine(id) {
    const line = await MaterialInwardLine.findByPk(id)
    if (!line) throw new NotFoundError('Material Inward Line')
    const batches = await Batch.findAll({ where: { materialInwardLineId: id, status: 'open' } })
    for (const b of batches) {
      await b.update({ status: 'released' })
      await BatchEvent.create({ batchId: b.id, eventType: 'released', description: 'Released from quarantine' })
    }
    return { id, status: 'released' }
  }

  async rejectQuarantine(id) {
    const line = await MaterialInwardLine.findByPk(id)
    if (!line) throw new NotFoundError('Material Inward Line')
    const batches = await Batch.findAll({ where: { materialInwardLineId: id, status: 'open' } })
    for (const b of batches) {
      await b.update({ status: 'rejected' })
      await BatchEvent.create({ batchId: b.id, eventType: 'rejected', description: 'Rejected from quarantine' })
    }
    return { id, status: 'rejected' }
  }

  /* ─────────── INVENTORY ALLOCATION ─────────── */

  async findAllInventoryAllocations(query) {
    const { search, batchId, workOrderId, page = 1, limit = 50 } = query
    const where = {}
    if (search) { where[Op.or] = [{ description: { [Op.iLike]: `%${search}%` } }, { remarks: { [Op.iLike]: `%${search}%` } }] }
    if (batchId) where.parentBatchId = batchId
    if (workOrderId) where.id = workOrderId
    const offset = (page - 1) * limit
    const { rows, count } = await Batch.findAndCountAll({
      where, offset, limit: parseInt(limit), order: [['createdAt', 'DESC']],
    })
    return { data: rows, total: count, page: parseInt(page), limit: parseInt(limit) }
  }

  async createInventoryAllocation(data) {
    const { batchId, workOrderId, allocatedQuantity, allocatedTo, notes } = data
    const payload = {
      parentBatchId: batchId || null,
      quantity: allocatedQuantity,
      description: allocatedTo ? `Allocated to: ${allocatedTo}` : 'Inventory allocation',
      remarks: notes || null,
    }
    return Batch.create(payload)
  }

  async findInventoryAllocationById(id) {
    const alloc = await Batch.findByPk(id)
    if (!alloc) throw new NotFoundError('Allocation')
    return alloc
  }

  async updateInventoryAllocation(id, data) {
    const alloc = await this.findInventoryAllocationById(id)
    await alloc.update(data)
    return alloc
  }

  async deleteInventoryAllocation(id) {
    const alloc = await this.findInventoryAllocationById(id)
    await alloc.destroy()
    return { id }
  }

  /* ─────────── STOCK REGISTER ─────────── */

  async findAllStockRegister(query) {
    const { search, page = 1, limit = 50 } = query
    const where = {}
    if (search) { where[Op.or] = [{ partNumber: { [Op.iLike]: `%${search}%` } }, { description: { [Op.iLike]: `%${search}%` } }] }
    const offset = (page - 1) * limit
    const { rows, count } = await StockRegister.findAndCountAll({ where, offset, limit: parseInt(limit), order: [['partNumber', 'ASC']] })
    return { data: rows, total: count, page: parseInt(page), limit: parseInt(limit) }
  }

  async createStockRegister(data) {
    const entry = await StockRegister.create(data)
    return entry
  }

  async findStockRegisterById(id) {
    const entry = await StockRegister.findByPk(id)
    if (!entry) throw new NotFoundError('Stock Register Entry')
    return entry
  }

  async updateStockRegister(id, data) {
    const entry = await this.findStockRegisterById(id)
    await entry.update(data)
    return entry
  }

  async deleteStockRegister(id) {
    const entry = await this.findStockRegisterById(id)
    await entry.destroy()
    return { id }
  }

  /* ─────────── MATERIAL ISSUES ─────────── */

  async findAllMaterialIssues(query) {
    const { search, startDate, endDate, page = 1, limit = 50 } = query
    const where = {}
    if (search) { where[Op.or] = [{ issueNo: { [Op.iLike]: `%${search}%` } }, { partNumber: { [Op.iLike]: `%${search}%` } }] }
    if (startDate || endDate) {
      where.date = {}
      if (startDate) where.date[Op.gte] = startDate
      if (endDate) where.date[Op.lte] = endDate
    }
    const offset = (page - 1) * limit
    const { rows, count } = await MaterialIssue.findAndCountAll({ where, offset, limit: parseInt(limit), order: [['date', 'DESC']] })
    return { data: rows, total: count, page: parseInt(page), limit: parseInt(limit) }
  }

  async createMaterialIssue(data) {
    const issue = await MaterialIssue.create(data)
    return issue
  }

  async findMaterialIssueById(id) {
    const issue = await MaterialIssue.findByPk(id)
    if (!issue) throw new NotFoundError('Material Issue')
    return issue
  }

  async updateMaterialIssue(id, data) {
    const issue = await this.findMaterialIssueById(id)
    await issue.update(data)
    return issue
  }

  async deleteMaterialIssue(id) {
    const issue = await this.findMaterialIssueById(id)
    await issue.destroy()
    return { id }
  }

  /* ─────────── REJECTION RETURNS ─────────── */

  async findAllRejectionReturns(query) {
    const { search, supplierName, startDate, endDate, page = 1, limit = 50 } = query
    const where = {}
    if (search) { where[Op.or] = [{ rejectionNo: { [Op.iLike]: `%${search}%` } }, { partNumber: { [Op.iLike]: `%${search}%` } }] }
    if (supplierName) where.supplierName = { [Op.iLike]: `%${supplierName}%` }
    if (startDate || endDate) {
      where.date = {}
      if (startDate) where.date[Op.gte] = startDate
      if (endDate) where.date[Op.lte] = endDate
    }
    const offset = (page - 1) * limit
    const { rows, count } = await RejectionReturn.findAndCountAll({ where, offset, limit: parseInt(limit), order: [['date', 'DESC']] })
    return { data: rows, total: count, page: parseInt(page), limit: parseInt(limit) }
  }

  async createRejectionReturn(data) {
    const rr = await RejectionReturn.create(data)
    return rr
  }

  async findRejectionReturnById(id) {
    const rr = await RejectionReturn.findByPk(id)
    if (!rr) throw new NotFoundError('Rejection Return')
    return rr
  }

  async updateRejectionReturn(id, data) {
    const rr = await this.findRejectionReturnById(id)
    await rr.update(data)
    return rr
  }

  async deleteRejectionReturn(id) {
    const rr = await this.findRejectionReturnById(id)
    await rr.destroy()
    return { id }
  }

  /* ─────────── PROCESS INVENTORY (Read-only View) ─────────── */

  async findProcessInventory(query) {
    const { drawingNo, batchNo, heatCode, page = 1, limit = 50 } = query
    const where = {}
    if (drawingNo) where[Op.or] = [{ batchNumber: { [Op.iLike]: `%${drawingNo}%` } }, { description: { [Op.iLike]: `%${drawingNo}%` } }]
    if (batchNo) where.batchNumber = { [Op.iLike]: `%${batchNo}%` }
    if (heatCode) where.heatNumber = { [Op.iLike]: `%${heatCode}%` }
    const offset = (page - 1) * limit
    const { rows, count } = await Batch.findAndCountAll({
      where, offset, limit: parseInt(limit), order: [['createdAt', 'DESC']],
      include: [{ association: 'materialInwardLine' }],
    })
    const data = rows.map((b) => ({
      batchId: b.id, batchNumber: b.batchNumber, heatCode: b.heatNumber,
      batchRemarks: b.remarks, quantity: b.quantity, status: b.status,
      challanNo: b.materialInwardLine?.materialInward?.challanNo,
      purchaseRefDate: b.materialInwardLine?.materialInward?.challanDate,
      qtyReceived: b.materialInwardLine?.quantity,
      drawingNo: b.materialInwardLine?.materialCode,
      drawingName: b.description,
    }))
    return { data, total: count, page: parseInt(page), limit: parseInt(limit) }
  }
}

module.exports = { MaterialService, materialService: new MaterialService() }
