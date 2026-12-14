const { Op } = require('sequelize')
const {
  Customer, Supplier, MaterialInward, MaterialInwardLine,
  Batch, BatchEvent, DeliveryChallan, DeliveryChallanLine,
  PurchaseOrder, PurchaseOrderLine, PurchaseOrderTerm, PurchaseOrderTermSelection, PurchaseOrderPayment,
  StockRegister, MaterialIssue, RmPicklistDeliveryChallan, MaterialReturn, MaterialRequirement, RejectionReturn,
  MaterialReturnedNote, OrderRegister,
  OutsourcingOrder, OutsourcingOrderLine, OutsourcingOrderLineMaterial,
  PurchaseInward, PurchaseInwardLine, Location,
  sequelize,
} = require('../models')
const { AppError, NotFoundError, getPlantCode, getPlantSqlFilter, decryptAssociations, emitEvent, notifyInApp } = require('@aerospace/shared-utils')
const { shortageService } = require('./shortage.service')
const { purchaseHistoryService } = require('./purchase-history.service')
const { buildRmPicklistDeliveryChallanWorkbook } = require('../utils/rm-delivery-challan-workbook')
const { resolveDocumentSeries } = require('@aerospace/shared-utils')

const num = (value) => {
  const n = Number(value)
  return Number.isFinite(n) ? n : 0
}

async function lookupPartUnit({ partId = null, partNo = null } = {}) {
  if (!partId && !partNo) return null
  const [rows] = await sequelize.query(`
    SELECT part_no, unit
    FROM parts
    WHERE deleted_at IS NULL
      AND (
        CAST(:partId AS text) IS NOT NULL AND id::text = CAST(:partId AS text)
        OR CAST(:partNo AS text) IS NOT NULL AND part_no = CAST(:partNo AS text)
      )
    LIMIT 1
  `, { replacements: { partId: partId || null, partNo: partNo || null } })
  return rows?.[0] || null
}

async function canonicalUnit({ partId = null, partNo = null, unit = null } = {}) {
  const part = await lookupPartUnit({ partId, partNo })
  if (part) {
    if (unit && String(unit) !== String(part.unit)) {
      throw new AppError(400, `Unit ${unit} does not match the part unit ${part.unit} for ${part.part_no}`)
    }
    return part.unit
  }
  return unit || null
}

const roundQty = (value) => Math.round(num(value) * 10000) / 10000
const roundMoney = (value) => Math.round(num(value) * 100) / 100

function normalizeBreakdownEntry(entry, fallback = {}) {
  const name = String(entry?.name || entry?.subAssemblyName || fallback.name || '').trim()
  const subAssemblyQtyPerProduct = entry?.subAssemblyQtyPerProduct ?? fallback.subAssemblyQtyPerProduct
  const subAssemblyQtyTotal = entry?.subAssemblyQtyTotal ?? fallback.subAssemblyQtyTotal
  return {
    subAssemblyId: entry?.subAssemblyId || entry?.subAssemblyID || fallback.subAssemblyId || null,
    code: String(entry?.code || entry?.subAssemblyCode || fallback.code || '').trim() || null,
    name: name || 'Direct',
    qtyPerProduct: roundQty(entry?.qtyPerProduct ?? entry?.quantityRequired ?? fallback.qtyPerProduct),
    qtyTotal: roundQty(entry?.qtyTotal ?? entry?.quantityTotal ?? fallback.qtyTotal),
    subAssemblyQtyPerProduct: subAssemblyQtyPerProduct != null ? roundQty(subAssemblyQtyPerProduct) : null,
    subAssemblyQtyTotal: subAssemblyQtyTotal != null ? roundQty(subAssemblyQtyTotal) : null,
  }
}

function breakdownForRequirementRow(row) {
  const raw = Array.isArray(row.subAssemblyBreakdown) ? row.subAssemblyBreakdown : []
  if (raw.length > 0) {
    return raw.map((entry) => normalizeBreakdownEntry(entry, {
      subAssemblyId: row.subAssemblyId,
      code: row.subAssemblyCode,
      name: row.subAssemblyName,
      qtyPerProduct: row.quantityRequired,
      qtyTotal: row.quantityTotal,
    }))
  }
  return [normalizeBreakdownEntry({}, {
    subAssemblyId: row.subAssemblyId,
    code: row.subAssemblyCode,
    name: row.subAssemblyName || 'Direct',
    qtyPerProduct: row.quantityRequired,
    qtyTotal: row.quantityTotal,
  })]
}

function mergeBreakdownEntries(entries) {
  const merged = []
  const index = new Map()
  for (const entry of entries) {
    const key = entry.subAssemblyId
      ? `id:${entry.subAssemblyId}`
      : `name:${(entry.code || '').toLowerCase()}|${entry.name.toLowerCase()}`
    if (!index.has(key)) {
      const copy = { ...entry }
      index.set(key, copy)
      merged.push(copy)
      continue
    }
    const target = index.get(key)
    target.qtyPerProduct = roundQty(target.qtyPerProduct + entry.qtyPerProduct)
    target.qtyTotal = roundQty(target.qtyTotal + entry.qtyTotal)
    if (entry.subAssemblyQtyPerProduct != null && target.subAssemblyQtyPerProduct == null) {
      target.subAssemblyQtyPerProduct = entry.subAssemblyQtyPerProduct
    }
    if (entry.subAssemblyQtyTotal != null) {
      target.subAssemblyQtyTotal = Math.max(roundQty(num(target.subAssemblyQtyTotal)), roundQty(entry.subAssemblyQtyTotal))
    }
  }
  return merged
}

function aggregateRequirementRows(rows) {
  const byPart = new Map()
  for (const row of rows) {
    const partNo = String(row.componentPartNo || '').trim()
    if (!partNo) continue
    const key = partNo.toLowerCase()
    const breakdown = breakdownForRequirementRow(row)
    const existing = byPart.get(key)

    if (!existing) {
      byPart.set(key, {
        ...row,
        componentPartNo: partNo,
        quantityRequired: roundQty(row.quantityRequired),
        quantityTotal: roundQty(row.quantityTotal),
        subAssemblyBreakdown: breakdown,
      })
      continue
    }

    const existingUnit = String(existing.unit || '').trim().toLowerCase()
    const nextUnit = String(row.unit || '').trim().toLowerCase()
    if (existingUnit && nextUnit && existingUnit !== nextUnit) {
      throw new AppError(400, `Unit mismatch for component ${partNo}: ${existing.unit} vs ${row.unit}`)
    }
    if (!existing.unit && row.unit) existing.unit = row.unit
    if (!existing.componentPartName && row.componentPartName) existing.componentPartName = row.componentPartName
    if (!existing.productPartNo && row.productPartNo) existing.productPartNo = row.productPartNo
    if (!existing.productPartName && row.productPartName) existing.productPartName = row.productPartName

    existing.quantityRequired = roundQty(num(existing.quantityRequired) + num(row.quantityRequired))
    existing.quantityTotal = roundQty(num(existing.quantityTotal) + num(row.quantityTotal))
    existing.subAssemblyBreakdown = mergeBreakdownEntries([
      ...existing.subAssemblyBreakdown,
      ...breakdown,
    ])
  }

  for (const row of byPart.values()) {
    const breakdown = mergeBreakdownEntries(row.subAssemblyBreakdown)
    const names = [...new Set(breakdown.map((entry) => entry.name).filter(Boolean))]
    const codes = [...new Set(breakdown.map((entry) => entry.code).filter(Boolean))]
    const subEntries = breakdown.filter((entry) => entry.subAssemblyId)
    row.subAssemblyBreakdown = breakdown
    row.subAssemblyName = names.join(', ') || null
    row.subAssemblyCode = codes.join(', ') || null
    row.subAssemblyId = breakdown.length === 1 && subEntries.length === 1 ? subEntries[0].subAssemblyId : null
  }

  return [...byPart.values()]
}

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
    const { rows, count } = await Customer.findAndCountAll({ where, offset, limit: parseInt(limit), order: [['createdAt', 'DESC']] })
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
    await decryptAssociations(rows)
    return { data: rows, total: count, page: parseInt(page), limit: parseInt(limit) }
  }

  async createMaterialInward(data) {
    const { lines, ...header } = data
    const result = await sequelize.transaction(async (tx) => {
      const inward = await MaterialInward.create(header, { transaction: tx })
      if (lines && lines.length) {
        const lineData = []
        for (const l of lines) {
          const unit = await canonicalUnit({ partId: l.partId, partNo: l.materialCode, unit: l.unit })
          lineData.push({ ...l, unit, materialInwardId: inward.id })
        }
        await MaterialInwardLine.bulkCreate(lineData, { transaction: tx })
      }
      return MaterialInward.findByPk(inward.id, { transaction: tx, include: [{ association: 'lines' }] })
    })
    return result
  }

  async findMaterialInwardById(id) {
    const record = await MaterialInward.findByPk(id, { include: [{ association: 'lines' }, { association: 'customer' }] })
    if (!record) throw new NotFoundError('Material Inward')
    await decryptAssociations(record)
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
        const lineData = []
        for (const l of lines) {
          const unit = await canonicalUnit({ partId: l.partId, partNo: l.materialCode, unit: l.unit })
          lineData.push({ ...l, unit, materialInwardId: id })
        }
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
    emitEvent('batch.completed', { batchId: batch.id, batchNumber: batch.batchNumber, quantity: batch.quantity, description: batch.description })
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
    await decryptAssociations(rows)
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
    await decryptAssociations(dc)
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
      order: [['createdAt', 'DESC']],
      include: [
        { association: 'lines' },
        { association: 'customer', attributes: ['id', 'name'] },
        { association: 'supplier', attributes: ['id', 'name'] },
      ],
    })
    await decryptAssociations(rows)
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
      where, offset, limit: parseInt(limit), order: [['createdAt', 'DESC']],
      include: [{ association: 'customer', attributes: ['id', 'name', 'code'] }],
    })
    await decryptAssociations(rows)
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

  /* ─────────── PURCHASE ORDER ─────────── */

  _attachPaymentInfo(po) {
    const json = po?.toJSON ? po.toJSON() : po
    const total = roundMoney(json.totalPayableAmount)
    const paid = roundMoney(json.paidAmount)
    const balance = roundMoney(Math.max(0, total - paid))
    const paymentStatus = paid <= 0 ? 'unpaid' : paid >= total - 0.01 ? 'paid' : 'partially_paid'
    return { ...json, paidAmount: paid, balanceAmount: balance, paymentStatus }
  }

  async _attachDeliveryInfo(po, options = {}) {
    const json = po.toJSON ? po.toJSON() : po
    const lines = json.lines || []
    if (!lines.length) return { ...this._attachPaymentInfo(json), deliveryStatus: 'open' }
    const lineIds = lines.map((l) => l.id)
    const plantScope = getPlantSqlFilter('pi.plant_id')
    const agg = await sequelize.query(
      `SELECT pil.purchase_order_line_id AS "lineId",
              COALESCE(SUM(pil.quantity_received), 0) AS received,
              COALESCE(SUM(pil.quantity_rejected), 0) AS rejected
       FROM purchase_inward_lines pil
       JOIN purchase_inwards pi ON pi.id = pil.purchase_inward_id
       WHERE pil.purchase_order_line_id IN (:lineIds) AND pi.deleted_at IS NULL AND pil.deleted_at IS NULL${plantScope.clause}
       GROUP BY pil.purchase_order_line_id`,
      {
        replacements: { lineIds, ...plantScope.replacements },
        type: sequelize.QueryTypes.SELECT,
        ...(options.transaction ? { transaction: options.transaction } : {}),
      }
    )
    const byLine = {}
    agg.forEach((a) => { byLine[a.lineId] = { received: parseFloat(a.received), rejected: parseFloat(a.rejected) } })
    const enriched = lines.map((l) => {
      const received = byLine[l.id]?.received || 0
      const rejected = byLine[l.id]?.rejected || 0
      const qty = parseFloat(l.quantity)
      const pending = Math.max(0, qty - received + rejected)
      return { ...l, received, rejected, pending, fullyDelivered: qty - received + rejected <= 0 }
    })
    const deliveryStatus = enriched.every((l) => l.fullyDelivered)
      ? 'complete'
      : enriched.some((l) => l.received > 0) ? 'partial' : 'open'
    return { ...this._attachPaymentInfo(json), lines: enriched, deliveryStatus }
  }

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
      include: [{ association: 'supplier', attributes: ['id', 'name', 'code'] }, { association: 'lines' }, { association: 'termSelections' }],
    })
    await decryptAssociations(rows)
    const data = []
    for (const r of rows) {
      try { data.push(await this._attachDeliveryInfo(r)) } catch (e) { data.push({ ...this._attachPaymentInfo(r), deliveryStatus: 'open' }) }
    }
    return { data, total: count, page: parseInt(page), limit: parseInt(limit) }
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
      const loaded = await PurchaseOrder.findByPk(po.id, { transaction: tx, include: [{ association: 'lines' }, { association: 'termSelections' }] })
      await decryptAssociations(loaded)
      return loaded
    })
    emitEvent('purchase_order.created', { poId: result.id, poNumber: result.poNumber, supplierName: result.supplierName, totalAmount: result.totalAmount })
    await shortageService.onPoCreated(result).catch((e) => console.error('[shortage] onPoCreated:', e.message))
    return result
  }

  async createPurchaseOrderPayment(id, data, meta = {}) {
    const amount = roundMoney(data.amount)
    if (amount <= 0) throw new AppError(400, 'Payment amount must be greater than zero')

    await sequelize.transaction(async (tx) => {
      const po = await PurchaseOrder.findByPk(id, { transaction: tx, lock: tx.LOCK.UPDATE })
      if (!po) throw new NotFoundError('Purchase Order')
      if (po.status === 'draft') throw new AppError(400, 'Approve the purchase order before recording payment')

      const total = roundMoney(po.totalPayableAmount)
      const paid = roundMoney(po.paidAmount)
      const balance = roundMoney(total - paid)
      if (total <= 0) throw new AppError(400, 'Purchase order total is not set')
      if (balance <= 0) throw new AppError(400, 'Purchase order is already fully paid')

      const withLines = await PurchaseOrder.findByPk(id, {
        transaction: tx,
        include: [{ association: 'lines' }],
      })
      const delivery = await this._attachDeliveryInfo(withLines, { transaction: tx })

      if (data.paymentType === 'advance') {
        if (!po.hasAdvancePayment) throw new AppError(400, 'Advance payment is not enabled for this purchase order')
        if (paid > 0) throw new AppError(400, 'Advance payment has already been recorded for this purchase order')
        if (amount >= balance) throw new AppError(400, 'Advance amount must be less than the balance; use Full Payment instead')
      } else if (data.paymentType === 'full') {
        if (Math.abs(amount - balance) > 0.01) throw new AppError(400, `Full payment must equal the balance amount ${balance.toFixed(2)}`)
        if (paid > 0 && delivery.deliveryStatus !== 'complete') {
          throw new AppError(400, 'All items must be received before paying the remaining balance')
        }
      } else if (data.paymentType === 'balance') {
        if (paid <= 0) throw new AppError(400, 'No advance payment has been recorded for this purchase order')
        if (delivery.deliveryStatus !== 'complete') throw new AppError(400, 'All items must be received before paying the balance')
        if (Math.abs(amount - balance) > 0.01) throw new AppError(400, `Balance payment must equal the balance amount ${balance.toFixed(2)}`)
      } else {
        throw new AppError(400, 'Invalid payment type')
      }

      if (amount > balance + 0.01) throw new AppError(400, 'Payment amount cannot exceed the balance')

      const nextPaid = roundMoney(paid + amount)
      const paymentStatus = nextPaid >= total - 0.01 ? 'paid' : 'partially_paid'

      await PurchaseOrderPayment.create({
        purchaseOrderId: po.id,
        paymentType: data.paymentType,
        amount,
        paymentDate: data.paymentDate || new Date().toISOString().slice(0, 10),
        reference: data.reference || null,
        notes: data.notes || null,
        createdBy: meta.userId || null,
      }, { transaction: tx })

      await po.update({ paidAmount: nextPaid, paymentStatus }, { transaction: tx })
    })

    return this.findPurchaseOrderById(id)
  }

  async findPurchaseOrderPayments(id) {
    const po = await PurchaseOrder.findByPk(id)
    if (!po) throw new NotFoundError('Purchase Order')
    return PurchaseOrderPayment.findAll({
      where: { purchaseOrderId: id },
      order: [['createdAt', 'DESC']],
    })
  }

  async findPurchaseOrderById(id) {
    const po = await this._findPOInstance(id)
    return this._attachDeliveryInfo(po)
  }

  async _findPOInstance(id) {
    const po = await PurchaseOrder.findByPk(id, {
      include: [
        { association: 'supplier', attributes: ['id', 'name', 'code'] },
        { association: 'lines' },
        { association: 'termSelections', include: [{ association: 'term' }] },
      ],
    })
    if (!po) throw new NotFoundError('Purchase Order')
    await decryptAssociations(po)
    return po
  }

  async updatePurchaseOrder(id, data) {
    const { items, termIds, ...header } = data
    const po = await this._findPOInstance(id)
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
    const po = await this._findPOInstance(id)
    if (po.status !== 'draft') throw new AppError(400, 'Only draft POs can be approved')
    await po.update({ status: 'approved' })
    const result = await this.findPurchaseOrderById(id)
    emitEvent('purchase_order.approved', { poId: result.id, poNumber: result.poNumber, supplierName: result.supplierName })
    return result
  }

  async amendPurchaseOrder(id, data) {
    const po = await this._findPOInstance(id)
    if (po.status !== 'approved') throw new AppError(400, 'Only approved POs can be amended')
    const revision = (po.revision || 1) + 1
    await po.update({ ...data, status: 'approved', revision })
    return this.findPurchaseOrderById(po.id)
  }

  async trackPurchaseOrder(id) {
    return this.findPurchaseOrderById(id)
  }

  async deletePurchaseOrder(id) {
    const po = await this._findPOInstance(id)
    if (po.status !== 'draft') throw new AppError(400, 'Only draft POs can be deleted')
    await po.destroy()
    return { id }
  }

  /* ─────────── PURCHASE INWARD (goods received against PO) ─────────── */

  async findAllPurchaseInwards(query) {
    const { search, supplierId, status, startDate, endDate, page = 1, limit = 50 } = query
    const where = {}
    if (search) {
      where[Op.or] = [
        { orderNumber: { [Op.iLike]: `%${search}%` } },
        { supplierName: { [Op.iLike]: `%${search}%` } },
        { dcReference: { [Op.iLike]: `%${search}%` } },
      ]
    }
    if (supplierId) where.supplierId = supplierId
    if (status) where.status = status
    if (startDate || endDate) {
      where.dcDate = {}
      if (startDate) where.dcDate[Op.gte] = startDate
      if (endDate) where.dcDate[Op.lte] = endDate
    }
    const offset = (page - 1) * limit
    const { rows, count } = await PurchaseInward.findAndCountAll({
      where, offset, limit: parseInt(limit), order: [['createdAt', 'DESC']],
      include: [{ association: 'lines' }],
    })
    return { data: rows, total: count, page: parseInt(page), limit: parseInt(limit) }
  }

  async findPurchaseInwardById(id) {
    const inward = await PurchaseInward.findByPk(id, {
      include: [{ association: 'lines' }, { association: 'purchaseOrder' }],
    })
    if (!inward) throw new NotFoundError('Purchase Inward')
    await decryptAssociations(inward)
    return inward
  }

  async createPurchaseInward(data) {
    const { lines, ...header } = data
    if (header.dcDate === '' || header.dcDate === undefined) header.dcDate = null
    const result = await sequelize.transaction(async (tx) => {
      const inward = await PurchaseInward.create(header, { transaction: tx })
      if (lines && lines.length) {
        const lineData = await Promise.all(lines.map((l) => this.linkInwardLine(l, header.purchaseOrderId, inward.id)))
        await this.validateOverReceiving(lineData, inward.id, tx)
        await PurchaseInwardLine.bulkCreate(lineData, { transaction: tx })
      }
      return PurchaseInward.findByPk(inward.id, { transaction: tx, include: [{ association: 'lines' }] })
    })
    notifyInApp({
      eventKey: 'material_inward',
      title: 'Material inward received — incoming inspection pending',
      body: `PO ${result.orderNumber} from ${result.supplierName}`,
      link: '/dashboard/quality/incoming-inspection',
      data: { purchaseInwardId: result.id, orderNumber: result.orderNumber },
      target: { role: 'qa-inspector' },
    })
    await shortageService.onInwardCreated(result).catch((e) => console.error('[shortage] onInwardCreated:', e.message))
    return result
  }

  async validateOverReceiving(lineData, excludeInwardId, tx) {
    const poLineIds = lineData.filter((l) => l.purchaseOrderLineId).map((l) => l.purchaseOrderLineId)
    if (!poLineIds.length) return
    const plantScope = getPlantSqlFilter('pi.plant_id')
    const agg = await sequelize.query(
      `SELECT pil.purchase_order_line_id AS "lineId",
              COALESCE(SUM(pil.quantity_received), 0) AS received,
              COALESCE(SUM(pil.quantity_rejected), 0) AS rejected
       FROM purchase_inward_lines pil
       JOIN purchase_inwards pi ON pi.id = pil.purchase_inward_id
       WHERE pil.purchase_order_line_id IN (:lineIds) AND pi.deleted_at IS NULL AND pil.deleted_at IS NULL${plantScope.clause}
       AND pi.id != :excludeId
       GROUP BY pil.purchase_order_line_id`,
      { replacements: { lineIds: poLineIds, excludeId: excludeInwardId || '00000000-0000-0000-0000-000000000000', ...plantScope.replacements }, type: sequelize.QueryTypes.SELECT, transaction: tx }
    )
    const receivedMap = {}
    agg.forEach((a) => { receivedMap[a.lineId] = { received: parseFloat(a.received), rejected: parseFloat(a.rejected) } })
    for (const line of lineData) {
      if (!line.purchaseOrderLineId) continue
      const already = receivedMap[line.purchaseOrderLineId]?.received || 0
      const alreadyRejected = receivedMap[line.purchaseOrderLineId]?.rejected || 0
      const receiving = Number(line.quantityReceived) || 0
      const poLine = await PurchaseOrderLine.findByPk(line.purchaseOrderLineId, { transaction: tx })
      if (poLine) {
        const ordered = parseFloat(poLine.quantity)
        const netReceived = already - alreadyRejected
        if (netReceived + receiving > ordered) {
          const partNo = line.partNumber || poLine.partNumber || 'unknown'
          const pending = Math.max(0, ordered - netReceived)
          throw new AppError(400, `Over-receiving not allowed for ${partNo}: ordered ${ordered}, received ${already}, rejected ${alreadyRejected}, pending ${pending}, trying to receive ${receiving}`)
        }
      }
    }
  }

  async linkInwardLine(l, purchaseOrderId, purchaseInwardId) {
    const line = { ...l, purchaseInwardId }
    if (line.requiredDate === '' || line.requiredDate === undefined) line.requiredDate = null
    if (line.dcDate === '' || line.dcDate === undefined) line.dcDate = null
    let poLine = null
    if (line.purchaseOrderLineId) {
      poLine = await PurchaseOrderLine.findByPk(line.purchaseOrderLineId)
    } else if (line.partNumber && purchaseOrderId) {
      poLine = await PurchaseOrderLine.findOne({ where: { purchaseOrderId, partNumber: line.partNumber } })
      if (poLine) line.purchaseOrderLineId = poLine.id
    }
    if (poLine) {
      if (line.quantityOrdered == null) line.quantityOrdered = poLine.quantity
      if (!line.unit) line.unit = poLine.unit
      if (!line.description) line.description = poLine.description
      if (!line.revision) line.revision = poLine.revision
      if (!line.make) line.make = poLine.make
      if (!line.manufacturer) line.manufacturer = poLine.manufacturer
    }
    return line
  }

  async updatePurchaseInward(id, data) {
    const { lines, ...header } = data
    const inward = await this.findPurchaseInwardById(id)
    if (inward.status === 'closed') throw new AppError(400, 'Cannot update a closed inward')
    const poId = header.purchaseOrderId || inward.purchaseOrderId
    await sequelize.transaction(async (tx) => {
      await inward.update(header, { transaction: tx })
      if (lines && lines.length) {
        await PurchaseInwardLine.destroy({ where: { purchaseInwardId: id }, transaction: tx })
        const lineData = await Promise.all(lines.map((l) => this.linkInwardLine(l, poId, id)))
        await this.validateOverReceiving(lineData, id, tx)
        await PurchaseInwardLine.bulkCreate(lineData, { transaction: tx })
      }
    })
    return this.findPurchaseInwardById(id)
  }

  async deletePurchaseInward(id) {
    const inward = await this.findPurchaseInwardById(id)
    await inward.destroy()
    return { id }
  }

  async inspectPurchaseInward(id, data) {
    const inward = await this.findPurchaseInwardById(id)
    if (!inward.lines || !inward.lines.length) throw new AppError(400, 'No lines on this inward')
    const affected = []
    await sequelize.transaction(async (tx) => {
      for (const item of data.lines) {
        const line = await PurchaseInwardLine.findByPk(item.purchaseInwardLineId, {
          transaction: tx,
          lock: tx.LOCK.UPDATE,
        })
        if (!line || line.purchaseInwardId !== id) throw new NotFoundError('Purchase Inward Line')
        const received = Number(line.quantityReceived) || 0
        const accepted = Number(item.quantityAccepted) || 0
        const rejected = Number(item.quantityRejected) || 0
        if (accepted + rejected > received) {
          throw new AppError(400, `Accepted + rejected (${accepted + rejected}) cannot exceed received (${received})`)
        }
        const status = rejected === 0 ? 'passed' : accepted === 0 ? 'rejected' : 'partial'
        const prevAccepted = Number(line.quantityAccepted) || 0
        const stockDelta = accepted - prevAccepted
        await line.update({
          inspectionStatus: status,
          quantityAccepted: accepted,
          quantityRejected: rejected,
          rejectionReason: item.rejectionReason || null,
          inspectedBy: data.inspectedBy,
          inspectedAt: new Date(),
        }, { transaction: tx })
        affected.push({ partNumber: line.partNumber, quantityAccepted: accepted, quantityRejected: rejected })
        if (stockDelta !== 0) {
          const [entry] = await StockRegister.findOrCreate({
            where: { partNumber: line.partNumber || '', make: line.make || null, manufacturer: line.manufacturer || null },
            defaults: { partNumber: line.partNumber || '', description: line.description, unit: line.unit || null, currentStock: 0, make: line.make || null, manufacturer: line.manufacturer || null },
            transaction: tx,
          })
          const newStock = (Number(entry.currentStock) || 0) + stockDelta
          if (newStock < 0) {
            throw new AppError(400, `Insufficient stock for ${line.partNumber || 'part'} to apply inspection correction`)
          }
          await entry.update({
            currentStock: newStock,
            unit: entry.unit || line.unit || null,
            lastUpdated: new Date(),
          }, { transaction: tx })
        }
      }
    })
    const result = await this.findPurchaseInwardById(id)
    await shortageService.onInspectionDone(result, affected).catch((e) => console.error('[shortage] onInspectionDone:', e.message))
    return result
  }

  async returnPurchaseInward(id, data) {
    const inward = await this.findPurchaseInwardById(id)
    if (!inward.lines || !inward.lines.length) throw new AppError(400, 'No lines on this inward')
    const today = new Date().toISOString().slice(0, 10)
    await sequelize.transaction(async (tx) => {
      for (const item of data.lines) {
        const line = inward.lines.find((l) => l.id === item.purchaseInwardLineId)
        if (!line) throw new NotFoundError('Purchase Inward Line')
        const rejected = Number(line.quantityRejected) || 0
        if (rejected <= 0) throw new AppError(400, 'Line has no rejected quantity to return')
        const alreadyReturned = Number(line.quantityReturned) || 0
        const qty = Number(item.quantityReturned) || 0
        if (alreadyReturned + qty > rejected) {
          throw new AppError(400, `Returned quantity (${alreadyReturned + qty}) cannot exceed rejected (${rejected})`)
        }
        const reason = item.reason || line.rejectionReason || null
        await RejectionReturn.create({
          rejectionNo: item.denote,
          date: today,
          supplierName: inward.supplierName,
          orderNumber: inward.orderNumber,
          dcReference: inward.dcReference,
          partNumber: line.partNumber || '',
          description: line.description,
          quantityRejected: qty,
          reason,
          purchaseInwardLineId: line.id,
          returnStatus: 'Returned',
        }, { transaction: tx })
        await line.update({
          quantityReturned: alreadyReturned + qty,
          returnDenote: item.denote,
          returnedAt: new Date(),
        }, { transaction: tx })
      }
    })
    return this.findPurchaseInwardById(id)
  }

  /* ─────────── PO TERMS (Admin) ─────────── */

  async findAllPOTerms() {
    const terms = await PurchaseOrderTerm.findAll({ where: { isActive: true }, order: [['createdAt', 'DESC']] })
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
    const { rows, count } = await Supplier.findAndCountAll({ where, offset, limit: parseInt(limit), order: [['createdAt', 'DESC']] })
    return { data: rows, total: count, page: parseInt(page), limit: parseInt(limit) }
  }

  async createVendor(data) {
    const vendor = await Supplier.create(data)
    emitEvent('supplier.created', { supplierId: vendor.id, name: vendor.name, code: vendor.code })
    return vendor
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

  async findAllLocations(query) {
    const { search } = query
    const where = {}
    if (search) { where[Op.or] = [{ name: { [Op.iLike]: `%${search}%` } }, { code: { [Op.iLike]: `%${search}%` } }] }
    const { rows, count } = await Location.findAndCountAll({ where, order: [['createdAt', 'DESC']] })
    return { data: rows, total: count }
  }

  async createLocation(data) {
    return Location.create(data)
  }

  async findLocationById(id) {
    const loc = await Location.findByPk(id)
    if (!loc) throw new NotFoundError('Location')
    return loc
  }

  async updateLocation(id, data) {
    const loc = await this.findLocationById(id)
    await loc.update(data)
    return loc
  }

  async deleteLocation(id) {
    const loc = await this.findLocationById(id)
    await loc.destroy()
    return { id }
  }

  async findAllStockRegister(query) {
    const { search, page = 1, limit = 50 } = query
    const where = {}
    if (search) { where[Op.or] = [{ partNumber: { [Op.iLike]: `%${search}%` } }, { description: { [Op.iLike]: `%${search}%` } }, { make: { [Op.iLike]: `%${search}%` } }, { manufacturer: { [Op.iLike]: `%${search}%` } }] }
    const offset = (page - 1) * limit
    const { rows, count } = await StockRegister.findAndCountAll({ where, offset, limit: parseInt(limit), order: [['partNumber', 'ASC']] })
    return { data: rows, total: count, page: parseInt(page), limit: parseInt(limit) }
  }

  async createStockRegister(data) {
    if (data.currentStock == null) data.currentStock = 0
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
    delete data.currentStock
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
    const { search, startDate, endDate, issueType, page = 1, limit = 50 } = query
    const where = {}
    if (issueType) where.issueType = issueType
    if (search) {
      where[Op.or] = [
        { issueNo: { [Op.iLike]: `%${search}%` } },
        { partNumber: { [Op.iLike]: `%${search}%` } },
        { rmPicklistNumber: { [Op.iLike]: `%${search}%` } },
        { outsourcingPoNumber: { [Op.iLike]: `%${search}%` } },
        { subAssemblyCode: { [Op.iLike]: `%${search}%` } },
        { subAssemblyName: { [Op.iLike]: `%${search}%` } },
      ]
    }
    if (startDate || endDate) {
      where.date = {}
      if (startDate) where.date[Op.gte] = startDate
      if (endDate) where.date[Op.lte] = endDate
    }
    const offset = (page - 1) * limit
    const { rows, count } = await MaterialIssue.findAndCountAll({ where, offset, limit: parseInt(limit), order: [['createdAt', 'DESC']] })
    return { data: rows, total: count, page: parseInt(page), limit: parseInt(limit) }
  }

  async findVendorStock(query) {
    const { search, vendorId, startDate, endDate, page = 1, limit = 50 } = query
    const where = { issueType: 'rm_picklist' }
    if (startDate || endDate) {
      where.date = {}
      if (startDate) where.date[Op.gte] = startDate
      if (endDate) where.date[Op.lte] = endDate
    }
    const issues = await MaterialIssue.findAll({
      where,
      subQuery: false,
      include: [
        {
          association: 'outsourcingOrder',
          attributes: ['id', 'rmPicklistNumber', 'outsourcingPoNumber', 'poDate', 'supplierId'],
          required: Boolean(vendorId),
          where: vendorId ? { supplierId: vendorId } : undefined,
          include: [{ association: 'supplier', attributes: ['id', 'name', 'code'] }],
        },
        {
          association: 'outsourcingOrderLine',
          attributes: ['id', 'productNo', 'productName', 'subAssemblyCode', 'subAssemblyName', 'quantity', 'unit'],
        },
        { association: 'outsourcingOrderLineMaterial', attributes: ['id', 'revision', 'quantityRequired'] },
      ],
      order: [['date', 'DESC'], ['createdAt', 'DESC']],
    })
    await decryptAssociations(issues)

    const orderLineIds = [...new Set(issues.map((issue) => issue.outsourcingOrderLineId).filter(Boolean))]
    const acceptedPlantScope = getPlantSqlFilter('oil.plant_id')
    const acceptedRows = orderLineIds.length
      ? await sequelize.query(
          `SELECT oil.outsourcing_order_line_id AS "lineId",
                  COALESCE(SUM(oil.quantity_accepted), 0) AS "accepted"
           FROM outsourcing_inward_lines oil
           JOIN outsourcing_inwards oi ON oi.id = oil.outsourcing_inward_id
           WHERE oil.outsourcing_order_line_id IN (:orderLineIds)
             AND oi.deleted_at IS NULL
             AND oil.deleted_at IS NULL
             AND oil.inspection_status IN ('passed', 'partial')${acceptedPlantScope.clause}
           GROUP BY oil.outsourcing_order_line_id`,
          { replacements: { orderLineIds, ...acceptedPlantScope.replacements }, type: sequelize.QueryTypes.SELECT }
        )
      : []
    const acceptedByOrderLine = new Map(acceptedRows.map((row) => [String(row.lineId), num(row.accepted)]))

    const partNumbers = [...new Set(issues.map((issue) => String(issue.partNumber || '').trim()).filter(Boolean))]
    const lastPurchases = partNumbers.length
      ? await purchaseHistoryService.findLastPurchases(partNumbers)
      : []
    const priceByPart = new Map(lastPurchases.map((purchase) => [
      String(purchase.partNumber || '').toLowerCase(),
      purchase,
    ]))

    const groups = new Map()
    const materialTargets = new Map()
    for (const issue of issues) {
      const order = issue.outsourcingOrder
      const line = issue.outsourcingOrderLine
      const material = issue.outsourcingOrderLineMaterial
      const supplier = order?.supplier
      const groupKey = [
        supplier?.id || '',
        order?.id || '',
        issue.outsourcingOrderLineId || issue.subAssemblyId || 'direct',
      ].join('|')
      const acceptedSubAssembly = acceptedByOrderLine.get(String(issue.outsourcingOrderLineId)) || 0

      let group = groups.get(groupKey)
      if (!group) {
        group = {
          id: groupKey,
          vendor: supplier ? { id: supplier.id, name: supplier.name, code: supplier.code } : null,
          rmPicklistNumber: issue.rmPicklistNumber || order?.rmPicklistNumber || null,
          outsourcingPoNumber: issue.outsourcingPoNumber || order?.outsourcingPoNumber || null,
          poDate: order?.poDate || null,
          productNo: line?.productNo || null,
          productName: line?.productName || null,
          subAssemblyCode: issue.subAssemblyCode || line?.subAssemblyCode || null,
          subAssemblyName: issue.subAssemblyName || line?.subAssemblyName || null,
          subAssemblyOrdered: roundQty(line?.quantity),
          subAssemblyReceived: roundQty(Math.min(acceptedSubAssembly, num(line?.quantity))),
          subAssemblyPending: roundQty(Math.max(0, num(line?.quantity) - acceptedSubAssembly)),
          lines: [],
          issuedQuantity: 0,
          receivedQuantity: 0,
          pendingQuantity: 0,
          issuedValue: 0,
          receivedValue: 0,
          pendingValue: 0,
          totalQuantity: 0,
          totalValue: 0,
          missingPriceCount: 0,
          _lineMap: new Map(),
        }
        groups.set(groupKey, group)
      }

      const price = priceByPart.get(String(issue.partNumber || '').toLowerCase())
      const lineKey = [
        issue.partNumber,
        issue.make,
        issue.manufacturer,
        issue.heatCode,
        issue.unit,
        material?.revision,
      ].join('|')
      const issueDate = issue.date || issue.createdAt

      let stockLine = group._lineMap.get(lineKey)
      const isNewStockLine = !stockLine
      if (!stockLine) {
        stockLine = {
          id: lineKey,
          partNumber: issue.partNumber,
          description: issue.description || null,
          revision: material?.revision || null,
          make: issue.make || null,
          manufacturer: issue.manufacturer || null,
          heatCode: issue.heatCode || null,
          unit: issue.unit || null,
          quantityIssued: 0,
          quantityReceived: 0,
          quantityPending: 0,
          unitPrice: price?.unitPrice ?? null,
          issuedValue: 0,
          receivedValue: 0,
          pendingValue: 0,
          totalValue: 0,
          pricePoNumber: price?.poNumber || null,
          pricePoDate: price?.poDate || null,
          issueNos: [],
          _firstIssueDate: issueDate,
          _materialId: issue.outsourcingOrderLineMaterialId || null,
        }
        group._lineMap.set(lineKey, stockLine)
      } else if (issueDate && (!stockLine._firstIssueDate || new Date(issueDate) < new Date(stockLine._firstIssueDate))) {
        stockLine._firstIssueDate = issueDate
      }

      if (isNewStockLine && stockLine._materialId && material) {
        const materialId = String(stockLine._materialId)
        let target = materialTargets.get(materialId)
        if (!target) {
          target = {
            quantity: roundQty(acceptedSubAssembly * num(material.quantityRequired)),
            lines: [],
          }
          materialTargets.set(materialId, target)
        }
        target.lines.push(stockLine)
      }

      stockLine.quantityIssued = roundQty(stockLine.quantityIssued + num(issue.quantityIssued))
      if (issue.issueNo && !stockLine.issueNos.includes(issue.issueNo)) stockLine.issueNos.push(issue.issueNo)
    }

    for (const target of materialTargets.values()) {
      let remaining = roundQty(target.quantity)
      const orderedLines = target.lines
        .slice()
        .sort((a, b) => new Date(a._firstIssueDate || 0).getTime() - new Date(b._firstIssueDate || 0).getTime())
      for (const stockLine of orderedLines) {
        if (remaining <= 0) break
        const take = roundQty(Math.min(num(stockLine.quantityIssued), remaining))
        if (take <= 0) continue
        stockLine.quantityReceived = roundQty(num(stockLine.quantityReceived) + take)
        remaining = roundQty(remaining - take)
      }
    }

    const grouped = []
    for (const group of groups.values()) {
      group.lines = [...group._lineMap.values()].map((line) => {
        const issued = num(line.quantityIssued)
        const received = roundQty(Math.min(issued, num(line.quantityReceived)))
        const pending = roundQty(Math.max(0, issued - received))
        const issuedValue = line.unitPrice == null ? 0 : roundMoney(issued * num(line.unitPrice))
        const receivedValue = line.unitPrice == null ? 0 : roundMoney(received * num(line.unitPrice))
        const pendingValue = line.unitPrice == null ? 0 : roundMoney(pending * num(line.unitPrice))
        if (line.unitPrice == null) group.missingPriceCount += 1
        group.issuedQuantity = roundQty(group.issuedQuantity + issued)
        group.receivedQuantity = roundQty(group.receivedQuantity + received)
        group.pendingQuantity = roundQty(group.pendingQuantity + pending)
        group.issuedValue = roundMoney(group.issuedValue + issuedValue)
        group.receivedValue = roundMoney(group.receivedValue + receivedValue)
        group.pendingValue = roundMoney(group.pendingValue + pendingValue)
        const { _firstIssueDate, _materialId, ...rest } = line
        return {
          ...rest,
          quantityReceived: received,
          quantityPending: pending,
          issuedValue,
          receivedValue,
          pendingValue,
          totalValue: pendingValue,
        }
      })
      group.subAssemblyPending = roundQty(Math.max(0, num(group.subAssemblyOrdered) - num(group.subAssemblyReceived)))
      group.totalQuantity = group.pendingQuantity
      group.totalValue = group.pendingValue
      delete group._lineMap
      grouped.push(group)
    }

    let filtered = grouped
    if (search) {
      const term = String(search).trim().toLowerCase()
      filtered = grouped.filter((group) => {
        const haystack = [
          group.vendor?.name,
          group.vendor?.code,
          group.rmPicklistNumber,
          group.outsourcingPoNumber,
          group.productNo,
          group.productName,
          group.subAssemblyCode,
          group.subAssemblyName,
          ...group.lines.flatMap((line) => [
            line.partNumber,
            line.description,
            line.make,
            line.manufacturer,
            line.heatCode,
            ...line.issueNos,
          ]),
        ]
        return haystack.some((value) => String(value || '').toLowerCase().includes(term))
      })
    }

    filtered.sort((a, b) => {
      const dateA = a.poDate ? new Date(a.poDate).getTime() : 0
      const dateB = b.poDate ? new Date(b.poDate).getTime() : 0
      if (dateB !== dateA) return dateB - dateA
      return String(b.rmPicklistNumber || '').localeCompare(String(a.rmPicklistNumber || ''))
    })

    const summary = filtered.reduce((acc, group) => {
      acc.vendorIds.add(group.vendor?.id || group.id)
      if (group.rmPicklistNumber) acc.picklists.add(group.rmPicklistNumber)
      acc.rmLines += group.lines.length
      acc.issuedQuantity = roundQty(acc.issuedQuantity + num(group.issuedQuantity))
      acc.receivedQuantity = roundQty(acc.receivedQuantity + num(group.receivedQuantity))
      acc.pendingQuantity = roundQty(acc.pendingQuantity + num(group.pendingQuantity))
      acc.issuedValue = roundMoney(acc.issuedValue + num(group.issuedValue))
      acc.receivedValue = roundMoney(acc.receivedValue + num(group.receivedValue))
      acc.pendingValue = roundMoney(acc.pendingValue + num(group.pendingValue))
      acc.missingPrices += group.missingPriceCount
      return acc
    }, {
      vendorIds: new Set(), picklists: new Set(), rmLines: 0,
      issuedQuantity: 0, receivedQuantity: 0, pendingQuantity: 0,
      issuedValue: 0, receivedValue: 0, pendingValue: 0, missingPrices: 0,
    })

    const pageNumber = Math.max(1, parseInt(page, 10) || 1)
    const pageSize = Math.max(1, parseInt(limit, 10) || 50)
    const offset = (pageNumber - 1) * pageSize
    return {
      data: filtered.slice(offset, offset + pageSize),
      total: filtered.length,
      page: pageNumber,
      limit: pageSize,
      summary: {
        vendors: summary.vendorIds.size,
        picklists: summary.picklists.size,
        rmLines: summary.rmLines,
        issuedQuantity: summary.issuedQuantity,
        receivedQuantity: summary.receivedQuantity,
        pendingQuantity: summary.pendingQuantity,
        issuedValue: summary.issuedValue,
        receivedValue: summary.receivedValue,
        pendingValue: summary.pendingValue,
        totalQuantity: summary.pendingQuantity,
        totalValue: summary.pendingValue,
        missingPrices: summary.missingPrices,
      },
    }
  }

  async findVendorStockVendors() {
    const plantScope = getPlantSqlFilter('mi.plant_id')
    const rows = await sequelize.query(
      `SELECT DISTINCT oo.supplier_id AS "supplierId"
       FROM material_issues mi
       JOIN outsourcing_orders oo ON oo.id = mi.outsourcing_order_id AND oo.deleted_at IS NULL
       WHERE mi.issue_type = 'rm_picklist'
         AND mi.deleted_at IS NULL
         AND oo.supplier_id IS NOT NULL${plantScope.clause}`,
      { replacements: plantScope.replacements, type: sequelize.QueryTypes.SELECT }
    )
    const supplierIds = [...new Set(rows.map((row) => row.supplierId).filter(Boolean))]
    if (!supplierIds.length) return []
    const suppliers = await Supplier.findAll({
      where: { id: { [Op.in]: supplierIds } },
      attributes: ['id', 'name', 'code'],
    })
    await decryptAssociations(suppliers)
    return suppliers
      .map((supplier) => ({ id: supplier.id, name: supplier.name, code: supplier.code }))
      .sort((a, b) => String(a.name || '').localeCompare(String(b.name || '')))
  }

  async findRmPicklistIssueDetails(orderId) {
    const order = await OutsourcingOrder.findByPk(orderId, {
      include: [
        {
          association: 'supplier',
          attributes: ['id', 'name', 'code', 'address', 'addressLine1', 'addressLine2', 'addressLine3', 'addressLine4', 'taxId'],
        },
        { association: 'lines', include: [{ association: 'materials' }] },
      ],
    })
    if (!order) throw new NotFoundError('RM Picklist')
    if (order.status !== 'approved') throw new AppError(400, 'Only approved RM picklists can be issued')
    await decryptAssociations(order)

    const lines = order.lines || []
    const materialIds = lines.flatMap((line) => (line.materials || []).map((material) => material.id))
    const existingIssues = materialIds.length
      ? await MaterialIssue.findAll({
          where: {
            issueType: 'rm_picklist',
            outsourcingOrderLineMaterialId: { [Op.in]: materialIds },
          },
          attributes: ['outsourcingOrderLineMaterialId', 'quantityIssued'],
        })
      : []
    const issuedByMaterial = new Map()
    for (const issue of existingIssues) {
      const key = String(issue.outsourcingOrderLineMaterialId)
      issuedByMaterial.set(key, roundQty((issuedByMaterial.get(key) || 0) + num(issue.quantityIssued)))
    }

    const partNumbers = [...new Set(lines.flatMap((line) => (line.materials || []).map((material) => String(material.partNo || '').trim())).filter(Boolean))]
    const lastPurchases = partNumbers.length ? await purchaseHistoryService.findLastPurchases(partNumbers) : []
    const priceByPart = new Map(lastPurchases.map((purchase) => [
      String(purchase.partNumber || '').toLowerCase(),
      purchase,
    ]))

    return {
      id: order.id,
      rmPicklistNumber: order.rmPicklistNumber,
      outsourcingPoNumber: order.outsourcingPoNumber,
      poDate: order.poDate,
      status: order.status,
      supplier: order.supplier ? {
        id: order.supplier.id,
        name: order.supplier.name,
        code: order.supplier.code,
        address: order.supplier.address,
        addressLine1: order.supplier.addressLine1,
        addressLine2: order.supplier.addressLine2,
        addressLine3: order.supplier.addressLine3,
        addressLine4: order.supplier.addressLine4,
        taxId: order.supplier.taxId,
      } : null,
      lines: lines.map((line) => {
        const lineJson = line.toJSON ? line.toJSON() : line
        const lineQty = num(lineJson.quantity)
        return {
          id: lineJson.id,
          productId: lineJson.productId,
          productNo: lineJson.productNo,
          productName: lineJson.productName,
          revision: lineJson.revision,
          subAssemblyId: lineJson.subAssemblyId,
          subAssemblyCode: lineJson.subAssemblyCode,
          subAssemblyName: lineJson.subAssemblyName,
          quantity: lineQty,
          unit: lineJson.unit,
          materials: (lineJson.materials || []).map((material) => {
            const totalRequired = roundQty(num(material.quantityRequired) * lineQty)
            const issuedQty = roundQty(issuedByMaterial.get(String(material.id)) || 0)
            const price = priceByPart.get(String(material.partNo || '').toLowerCase())
            return {
              id: material.id,
              outsourcingOrderLineId: lineJson.id,
              partId: material.partId,
              partNo: material.partNo,
              partName: material.partName,
              revision: material.revision,
              make: material.make,
              manufacturingNo: material.manufacturingNo,
              unit: material.unit || lineJson.unit || null,
              quantityRequired: num(material.quantityRequired),
              totalRequired,
              issuedQty,
              balanceQty: Math.max(0, roundQty(totalRequired - issuedQty)),
              unitPrice: price?.unitPrice ?? null,
              pricePoNumber: price?.poNumber || null,
              pricePoDate: price?.poDate || null,
            }
          }),
        }
      }),
    }
  }

  async createRmPicklistIssue(data) {
    const created = await sequelize.transaction(async (tx) => {
      const order = await OutsourcingOrder.findByPk(data.outsourcingOrderId, {
        transaction: tx,
        lock: tx.LOCK.UPDATE,
      })
      if (!order) throw new NotFoundError('RM Picklist')
      if (order.status !== 'approved') throw new AppError(400, 'Only approved RM picklists can be issued')

      const lines = await OutsourcingOrderLine.findAll({
        where: { outsourcingOrderId: order.id },
        include: [{ association: 'materials' }],
        transaction: tx,
      })
      const lineById = new Map(lines.map((line) => [String(line.id), line]))
      const materialById = new Map()
      for (const line of lines) {
        for (const material of line.materials || []) materialById.set(String(material.id), material)
      }

      const materialIds = [...materialById.keys()]
      const existingIssues = materialIds.length
        ? await MaterialIssue.findAll({
            where: {
              issueType: 'rm_picklist',
              outsourcingOrderLineMaterialId: { [Op.in]: materialIds },
            },
            attributes: ['outsourcingOrderLineMaterialId', 'quantityIssued'],
            transaction: tx,
          })
        : []
      const issuedByMaterial = new Map()
      for (const issue of existingIssues) {
        const key = String(issue.outsourcingOrderLineMaterialId)
        issuedByMaterial.set(key, roundQty((issuedByMaterial.get(key) || 0) + num(issue.quantityIssued)))
      }

      const payloads = []
      for (const row of data.rows || []) {
        const material = materialById.get(String(row.outsourcingOrderLineMaterialId))
        if (!material) throw new AppError(400, 'Selected RM line does not belong to this RM picklist')
        const line = lineById.get(String(material.outsourcingOrderLineId))
        if (!line) throw new AppError(400, 'Selected RM line has no parent outsourcing line')

        const qty = roundQty(row.quantityIssued)
        if (!(qty > 0)) continue
        const totalRequired = roundQty(num(material.quantityRequired) * num(line.quantity))
        const alreadyIssued = roundQty(issuedByMaterial.get(String(material.id)) || 0)
        const balance = Math.max(0, roundQty(totalRequired - alreadyIssued))
        if (qty > balance) {
          throw new AppError(400, `Issued qty for ${material.partNo} cannot exceed remaining balance (${balance})`)
        }

        payloads.push({
          issueNo: String(data.issueNo || '').trim(),
          date: data.date || null,
          partNumber: material.partNo,
          description: material.partName || null,
          quantityIssued: qty,
          remarks: data.remarks || null,
          make: row.make || null,
          manufacturer: row.manufacturer || null,
          heatCode: row.heatCode || null,
          issueType: 'rm_picklist',
          rmPicklistNumber: order.rmPicklistNumber || null,
          outsourcingOrderId: order.id,
          outsourcingPoNumber: order.outsourcingPoNumber,
          outsourcingOrderLineId: line.id,
          outsourcingOrderLineMaterialId: material.id,
          subAssemblyId: line.subAssemblyId || null,
          subAssemblyCode: line.subAssemblyCode || null,
          subAssemblyName: line.subAssemblyName || null,
          requiredQty: totalRequired,
          unit: material.unit || line.unit || null,
        })
        issuedByMaterial.set(String(material.id), roundQty(alreadyIssued + qty))
      }

      if (!payloads.length) throw new AppError(400, 'Enter issued quantity for at least one RM')

      const issues = []
      for (const payload of payloads) {
        const issue = await MaterialIssue.create(payload, { transaction: tx })
        await this.applyStockDelta(payload.partNumber, payload.description, -Number(payload.quantityIssued), tx, {
          make: payload.make,
          manufacturer: payload.manufacturer,
        })
        issues.push(issue)
      }
      return issues
    })
    return created
  }

  async findRmPicklistDeliveryChallan(orderId, issueNo) {
    const normalizedIssueNo = String(issueNo || '').trim()
    if (!normalizedIssueNo) throw new AppError(400, 'Issue No is required')
    return RmPicklistDeliveryChallan.findOne({
      where: { outsourcingOrderId: orderId, issueNo: normalizedIssueNo },
    })
  }

  async saveRmPicklistDeliveryChallan(orderId, data) {
    const issueNo = String(data.issueNo || '').trim()
    if (!issueNo) throw new AppError(400, 'Issue No is required')

    const issue = await MaterialIssue.findOne({
      where: {
        issueNo,
        outsourcingOrderId: orderId,
        issueType: 'rm_picklist',
      },
      attributes: ['id'],
    })
    if (!issue) throw new NotFoundError('RM picklist material issue')

    const issueAt = data.issueAt ? new Date(data.issueAt) : null
    if (issueAt && Number.isNaN(issueAt.getTime())) throw new AppError(400, 'Invalid issue date/time')

    const payload = {
      issueNo,
      challanNo: data.challanNo || null,
      challanDate: data.challanDate || null,
      natureOfJobWork: data.natureOfJobWork || null,
      modeOfTransport: data.modeOfTransport || null,
      issueAt,
      expectedDuration: data.expectedDuration || null,
    }

    const existing = await RmPicklistDeliveryChallan.findOne({
      where: { outsourcingOrderId: orderId, issueNo },
    })
    if (existing) {
      await existing.update(payload)
      return existing
    }
    return RmPicklistDeliveryChallan.create({
      ...payload,
      outsourcingOrderId: orderId,
    })
  }

  async exportRmPicklistDeliveryChallanExcel(data, res) {
    const docSeries = await resolveDocumentSeries('material.rm_picklist')
    const workbook = buildRmPicklistDeliveryChallanWorkbook({ ...data, docSeries })
    const challanNo = String(data?.header?.challanNo || data?.header?.issueNo || 'RM-DC')
      .replace(/[^a-z0-9_-]+/gi, '-')
      .replace(/^-+|-+$/g, '')
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
    res.setHeader('Content-Disposition', `attachment; filename=RM-DC-${challanNo || 'challan'}.xlsx`)
    await workbook.xlsx.write(res)
    res.end()
  }

  async findRequirementForIssue(data, tx) {
    if (data.mrRequirementId) {
      const byId = await MaterialRequirement.findByPk(data.mrRequirementId, { transaction: tx })
      if (byId) return byId
    }
    if (!data.mrNumber || !data.partNumber) return null
    const candidates = await MaterialRequirement.findAll({
      where: { mrNumber: data.mrNumber, componentPartNo: data.partNumber },
      order: [['createdAt', 'ASC']],
      transaction: tx,
    })
    return candidates.length === 1 ? candidates[0] : null
  }

  async recalculateRequirement(requirementId, tx) {
    if (!requirementId) return null
    const options = { transaction: tx }
    if (tx) options.lock = tx.LOCK.UPDATE
    const requirement = await MaterialRequirement.findByPk(requirementId, options)
    if (!requirement) return null
    const issuedSum = await MaterialIssue.sum('quantityIssued', {
      where: { mrRequirementId: requirementId },
      transaction: tx,
    })
    const issued = Number(issuedSum) || 0
    const required = Number(requirement.quantityTotal) || Number(requirement.quantityRequired) || 0
    const status = issued >= required ? 'Issued' : issued > 0 ? 'Partial' : 'Open'
    await requirement.update({ issuedQuantity: issued, status }, { transaction: tx })
    return requirement
  }

  async refreshRequirementShortage(requirementId) {
    if (!requirementId) return
    const requirement = await MaterialRequirement.findByPk(requirementId)
    if (!requirement) return
    await shortageService.evaluateRequirements(requirement).catch((e) => console.error('[shortage] refreshRequirement:', e.message))
  }

  async applyStockDelta(partNumber, description, delta, tx, extra = {}) {
    if (!partNumber) return null
    const unit = await canonicalUnit({ partNo: partNumber, unit: extra.unit })
    const where = { partNumber }
    if (unit) where.unit = unit
    if (extra.make) where.make = extra.make
    if (extra.manufacturer) where.manufacturer = extra.manufacturer
    const [entry] = await StockRegister.findOrCreate({
      where,
      defaults: {
        partNumber,
        description: description || '',
        currentStock: 0,
        make: extra.make || null,
        manufacturer: extra.manufacturer || null,
        unit,
      },
      transaction: tx,
    })
    if (!entry.unit && unit) {
      await entry.update({ unit }, { transaction: tx })
    }
    const current = Number(entry.currentStock) || 0
    const next = current + delta
    if (next < 0) {
      throw new AppError(400, `Insufficient stock for ${partNumber}${extra.make ? ' (' + extra.make + ')' : ''}: available ${current}, required ${-delta}`)
    }
    await entry.update({ currentStock: next, lastUpdated: new Date() }, { transaction: tx })
    return entry
  }

  async createMaterialIssue(data) {
    const unit = await canonicalUnit({ partNo: data.partNumber, unit: data.unit })
    const issue = await sequelize.transaction(async (tx) => {
      const payload = { ...data, unit }
      const requirement = await this.findRequirementForIssue(payload, tx)
      if (requirement) payload.mrRequirementId = requirement.id
      const created = await MaterialIssue.create(payload, { transaction: tx })
      const qty = Number(created.quantityIssued) || 0
      if (qty > 0) await this.applyStockDelta(created.partNumber, created.description, -qty, tx, { make: created.make, manufacturer: created.manufacturer, unit: created.unit })
      if (requirement) await this.recalculateRequirement(requirement.id, tx)
      return created
    })
    await this.refreshRequirementShortage(issue.mrRequirementId)
    return issue
  }

  async findMaterialIssueById(id) {
    const issue = await MaterialIssue.findByPk(id)
    if (!issue) throw new NotFoundError('Material Issue')
    return issue
  }

  async updateMaterialIssue(id, data) {
    const issue = await this.findMaterialIssueById(id)
    const oldQty = Number(issue.quantityIssued) || 0
    const oldPartNumber = issue.partNumber
    const oldDescription = issue.description
    const oldMake = issue.make
    const oldManufacturer = issue.manufacturer
    let previousRequirementId = null
    let nextRequirementId = null
    await sequelize.transaction(async (tx) => {
      const previousRequirement = await this.findRequirementForIssue({
        mrRequirementId: issue.mrRequirementId,
        mrNumber: issue.mrNumber,
        partNumber: issue.partNumber,
      }, tx)
      previousRequirementId = previousRequirement?.id || null

      const nextRequirement = await this.findRequirementForIssue({
        mrRequirementId: data.mrRequirementId,
        mrNumber: data.mrNumber ?? issue.mrNumber,
        partNumber: data.partNumber ?? issue.partNumber,
      }, tx)
      nextRequirementId = nextRequirement?.id || null

      const newQty = data.quantityIssued != null ? Number(data.quantityIssued) : oldQty
      if (issue.issueType === 'rm_picklist' && issue.outsourcingOrderLineMaterialId) {
        const required = Number(issue.requiredQty) || 0
        const otherIssued = await MaterialIssue.sum('quantityIssued', {
          where: {
            outsourcingOrderLineMaterialId: issue.outsourcingOrderLineMaterialId,
            issueType: 'rm_picklist',
            id: { [Op.ne]: issue.id },
          },
          transaction: tx,
        })
        const balance = Math.max(0, roundQty(required - (Number(otherIssued) || 0)))
        if (newQty > balance) {
          throw new AppError(400, `Issued qty for ${issue.partNumber} cannot exceed remaining balance (${balance})`)
        }
      }

      const payload = { ...data }
      if (nextRequirementId) payload.mrRequirementId = nextRequirementId
      if (payload.partNumber || payload.unit) {
        payload.unit = await canonicalUnit({ partNo: payload.partNumber || issue.partNumber, unit: payload.unit || issue.unit })
      }
      await issue.update(payload, { transaction: tx })

      const locationChanged = issue.partNumber !== oldPartNumber
        || (issue.make || null) !== (oldMake || null)
        || (issue.manufacturer || null) !== (oldManufacturer || null)
      if (locationChanged) {
        if (oldQty > 0) await this.applyStockDelta(oldPartNumber, oldDescription, oldQty, tx, { make: oldMake, manufacturer: oldManufacturer, unit: issue.unit })
        if (newQty > 0) await this.applyStockDelta(issue.partNumber, issue.description, -newQty, tx, { make: issue.make, manufacturer: issue.manufacturer, unit: issue.unit })
      } else if (newQty !== oldQty) {
        await this.applyStockDelta(issue.partNumber, issue.description, oldQty - newQty, tx, { make: issue.make, manufacturer: issue.manufacturer, unit: issue.unit })
      }
      if (previousRequirementId) await this.recalculateRequirement(previousRequirementId, tx)
      if (nextRequirementId && nextRequirementId !== previousRequirementId) {
        await this.recalculateRequirement(nextRequirementId, tx)
      }
    })
    await this.refreshRequirementShortage(previousRequirementId)
    if (nextRequirementId && nextRequirementId !== previousRequirementId) {
      await this.refreshRequirementShortage(nextRequirementId)
    }
    return issue
  }

  async deleteMaterialIssue(id) {
    const issue = await this.findMaterialIssueById(id)
    const qty = Number(issue.quantityIssued) || 0
    let requirementId = null
    await sequelize.transaction(async (tx) => {
      const requirement = await this.findRequirementForIssue({
        mrRequirementId: issue.mrRequirementId,
        mrNumber: issue.mrNumber,
        partNumber: issue.partNumber,
      }, tx)
      requirementId = requirement?.id || null
      await issue.destroy({ transaction: tx })
      if (qty > 0) await this.applyStockDelta(issue.partNumber, issue.description, qty, tx, { make: issue.make, manufacturer: issue.manufacturer })
      if (requirementId) await this.recalculateRequirement(requirementId, tx)
    })
    await this.refreshRequirementShortage(requirementId)
    return { id }
  }

  /* ─────────── MATERIAL RETURNS ─────────── */

  async findAllMaterialReturns(query) {
    const { search, startDate, endDate, page = 1, limit = 50 } = query
    const where = {}
    if (search) { where[Op.or] = [{ returnNo: { [Op.iLike]: `%${search}%` } }, { partNumber: { [Op.iLike]: `%${search}%` } }, { issueNo: { [Op.iLike]: `%${search}%` } }] }
    if (startDate || endDate) {
      where.date = {}
      if (startDate) where.date[Op.gte] = startDate
      if (endDate) where.date[Op.lte] = endDate
    }
    const offset = (page - 1) * limit
    const { rows, count } = await MaterialReturn.findAndCountAll({ where, offset, limit: parseInt(limit), order: [['createdAt', 'DESC']] })
    return { data: rows, total: count, page: parseInt(page), limit: parseInt(limit) }
  }

  async createMaterialReturn(data) {
    const unit = await canonicalUnit({ partNo: data.partNumber, unit: data.unit })
    return sequelize.transaction(async (tx) => {
      const ret = await MaterialReturn.create({ ...data, unit, verifiedAt: data.verifiedAt || new Date() }, { transaction: tx })
      const qty = Number(ret.quantityReturned) || 0
      if (qty > 0) await this.applyStockDelta(ret.partNumber, ret.description, qty, tx, { make: ret.make, manufacturer: ret.manufacturer })
      if (data.msIssueId) {
        const issue = await MaterialIssue.findByPk(data.msIssueId, { transaction: tx })
        if (issue) {
          const returned = (Number(issue.quantityReturned) || 0) + qty
          await issue.update({ quantityReturned: returned }, { transaction: tx })
        }
      }
      return ret
    })
  }

  async submitMaterialReturn(id) {
    return sequelize.transaction(async (tx) => {
      const ret = await MaterialReturn.findByPk(id, { transaction: tx, lock: tx.LOCK.UPDATE })
      if (!ret) throw new NotFoundError('Material Return')
      if (ret.verifiedAt) return ret
      const qty = Number(ret.quantityReturned) || 0
      if (qty > 0) await this.applyStockDelta(ret.partNumber, ret.description, qty, tx, { make: ret.make, manufacturer: ret.manufacturer })
      await ret.update({ verifiedAt: new Date() }, { transaction: tx })
      return ret
    })
  }

  async findMaterialReturnById(id) {
    const ret = await MaterialReturn.findByPk(id)
    if (!ret) throw new NotFoundError('Material Return')
    return ret
  }

  async updateMaterialReturn(id, data) {
    const ret = await this.findMaterialReturnById(id)
    const oldQty = Number(ret.quantityReturned) || 0
    const wasVerified = !!ret.verifiedAt
    const unit = data.partNumber || data.unit
      ? await canonicalUnit({ partNo: data.partNumber || ret.partNumber, unit: data.unit || ret.unit })
      : ret.unit
    return sequelize.transaction(async (tx) => {
      await ret.update({ ...data, unit }, { transaction: tx })
      const newQty = data.quantityReturned != null ? Number(data.quantityReturned) : oldQty
      if (wasVerified && newQty !== oldQty) await this.applyStockDelta(ret.partNumber, ret.description, newQty - oldQty, tx, { make: ret.make, manufacturer: ret.manufacturer })
      if (data.msIssueId) {
        const issue = await MaterialIssue.findByPk(data.msIssueId, { transaction: tx })
        if (issue) {
          const returned = Math.max(0, (Number(issue.quantityReturned) || 0) + newQty - oldQty)
          await issue.update({ quantityReturned: returned }, { transaction: tx })
        }
      }
      return ret
    })
  }

  async deleteMaterialReturn(id) {
    const ret = await this.findMaterialReturnById(id)
    const qty = Number(ret.quantityReturned) || 0
    const wasVerified = !!ret.verifiedAt
    return sequelize.transaction(async (tx) => {
      await ret.destroy({ transaction: tx })
      if (wasVerified && qty > 0) await this.applyStockDelta(ret.partNumber, ret.description, -qty, tx, { make: ret.make, manufacturer: ret.manufacturer })
      if (ret.msIssueId) {
        const issue = await MaterialIssue.findByPk(ret.msIssueId, { transaction: tx })
        if (issue) {
          const returned = Math.max(0, (Number(issue.quantityReturned) || 0) - qty)
          await issue.update({ quantityReturned: returned }, { transaction: tx })
        }
      }
    })
    return { id }
  }

  /* ─────────── MATERIAL RETURNED NOTES ─────────── */

  async findAllMaterialReturnedNotes(query) {
    const { search, startDate, endDate, page = 1, limit = 50 } = query
    const where = {}
    if (search) {
      where[Op.or] = [
        { returnNoteNo: { [Op.iLike]: `%${search}%` } },
        { componentPartNo: { [Op.iLike]: `%${search}%` } },
        { mrNumber: { [Op.iLike]: `%${search}%` } },
      ]
    }
    if (startDate || endDate) {
      where.date = {}
      if (startDate) where.date[Op.gte] = startDate
      if (endDate) where.date[Op.lte] = endDate
    }
    const offset = (page - 1) * limit
    const { rows, count } = await MaterialReturnedNote.findAndCountAll({ where, offset, limit: parseInt(limit), order: [['createdAt', 'DESC']] })
    return { data: rows, total: count, page: parseInt(page), limit: parseInt(limit) }
  }

  async createMaterialReturnedNote(data) {
    return sequelize.transaction(async (tx) => {
      const note = await MaterialReturnedNote.create(data, { transaction: tx })
      await this.createReturnForNote(note, tx)
      return note
    })
  }

  async createReturnForNote(note, tx) {
    const existing = await MaterialReturn.findOne({ where: { returnedNoteId: note.id }, transaction: tx })
    if (existing) return existing
    const unit = await canonicalUnit({ partNo: note.componentPartNo })
    const ret = await MaterialReturn.create({
      returnNo: note.returnNoteNo,
      unit,
      returnNoteNo: note.returnNoteNo,
      returnedNoteId: note.id,
      verifiedAt: null,
      date: note.date,
      mrNumber: note.mrNumber,
      partNumber: note.componentPartNo,
      description: note.componentPartName,
      quantityIssued: note.quantityIssued,
      quantityReturned: note.quantityReturned,
      reason: note.reason,
      remarks: note.remarks,
    }, { transaction: tx })
    return ret
  }

  async findMaterialReturnedNoteById(id) {
    const note = await MaterialReturnedNote.findByPk(id)
    if (!note) throw new NotFoundError('Material Returned Note')
    return note
  }

  async updateMaterialReturnedNote(id, data) {
    const note = await this.findMaterialReturnedNoteById(id)
    return sequelize.transaction(async (tx) => {
      const ret = await MaterialReturn.findOne({ where: { returnedNoteId: note.id }, transaction: tx })
      await note.update(data, { transaction: tx })
      if (ret) {
        const wasVerified = !!ret.verifiedAt
        const oldQty = Number(ret.quantityReturned) || 0
        const oldPart = ret.partNumber
        const newQty = Number(note.quantityReturned) || 0
        const newPart = note.componentPartNo
        await ret.update({
          returnNoteNo: note.returnNoteNo,
          date: note.date,
          mrNumber: note.mrNumber,
          partNumber: newPart,
          description: note.componentPartName,
          quantityIssued: note.quantityIssued,
          quantityReturned: newQty,
          reason: note.reason,
          remarks: note.remarks,
        }, { transaction: tx })
        if (wasVerified) {
          if (oldPart === newPart) {
            if (newQty !== oldQty) await this.applyStockDelta(newPart, note.componentPartName, newQty - oldQty, tx)
          } else {
            if (oldQty > 0) await this.applyStockDelta(oldPart, null, -oldQty, tx)
            if (newQty > 0) await this.applyStockDelta(newPart, note.componentPartName, newQty, tx)
          }
        }
      }
      return note
    })
  }

  async deleteMaterialReturnedNote(id) {
    const note = await this.findMaterialReturnedNoteById(id)
    return sequelize.transaction(async (tx) => {
      const ret = await MaterialReturn.findOne({ where: { returnedNoteId: note.id }, transaction: tx })
      if (ret) {
        const qty = Number(ret.quantityReturned) || 0
        const wasVerified = !!ret.verifiedAt
        await ret.destroy({ transaction: tx })
        if (wasVerified && qty > 0) await this.applyStockDelta(ret.partNumber, null, -qty, tx)
      }
      await note.destroy({ transaction: tx })
    })
    .then(() => ({ id }))
  }

  /* ─────────── MATERIAL REQUIREMENTS ─────────── */

  async findAllMaterialRequirements(query) {
    const { search, componentPartNo, workOrderId, status, page = 1, limit = 100 } = query
    const where = {}
    if (search) {
      where[Op.or] = [{ workOrderBatchNumber: { [Op.iLike]: `%${search}%` } }, { componentPartNo: { [Op.iLike]: `%${search}%` } }, { componentPartName: { [Op.iLike]: `%${search}%` } }]
    }
    if (componentPartNo) where.componentPartNo = { [Op.iLike]: componentPartNo }
    if (workOrderId) where.workOrderId = workOrderId
    if (status) where.status = status
    const offset = (page - 1) * limit
    const { rows, count } = await MaterialRequirement.findAndCountAll({ where, offset, limit: parseInt(limit), order: [['createdAt', 'DESC']] })
    return { data: rows, total: count, page: parseInt(page), limit: parseInt(limit) }
  }

  /* ─────────── MATERIAL REQUISITION ─────────── */

  async nextMrId() {
    const today = new Date().toISOString().slice(0, 10).replace(/-/g, '')
    const [[companyRow]] = await sequelize.query(`SELECT name FROM companies WHERE deleted_at IS NULL ORDER BY created_at ASC LIMIT 1`)
    let code = 'XX'
    if (companyRow?.name) {
      const words = companyRow.name.trim().split(/\s+/)
      code = words.length === 1
        ? words[0].slice(0, 2).toUpperCase()
        : words.map(w => w[0]).join('').toUpperCase().slice(0, 2)
    }
    const plantCode = getPlantCode()
    const prefix = `${plantCode ? `${plantCode}-` : ''}MR-${code}-${today}-`
    const last = await MaterialRequirement.findOne({
      where: { mrNumber: { [Op.like]: `${prefix}%` } },
      order: [['mrNumber', 'DESC']],
      paranoid: false,
    })
    let seq = 1
    if (last?.mrNumber) {
      const match = last.mrNumber.match(/(\d+)$/)
      if (match) seq = parseInt(match[1], 10) + 1
    }
    return `${prefix}${String(seq).padStart(3, '0')}`
  }

  async createMaterialRequirement(data) {
    const rows = Array.isArray(data) ? data : [data]
    return this.createMaterialRequirements(rows)
  }

  async createMaterialRequirements(data) {
    const rows = Array.isArray(data) ? data : [data]
    if (rows.length === 0) return []

    let mrNumber = rows[0].mrNumber || null
    const workOrderId = rows[0].workOrderId || null
    const batchNumber = rows[0].batchNumber || null
    const workOrderBatchNumber = rows[0].workOrderBatchNumber || null
    const batchKey = batchNumber || workOrderBatchNumber
    const batchField = batchNumber ? 'batchNumber' : 'workOrderBatchNumber'
    const productPartNo = rows[0].productPartNo || null

    let uniqueRows = aggregateRequirementRows(rows)
    if (uniqueRows.length === 0) return []

    if (batchKey && productPartNo) {
      const existingForBatch = await MaterialRequirement.findAll({
        where: { [batchField]: batchKey, productPartNo },
        order: [['createdAt', 'ASC']],
      })
      if (existingForBatch.length > 0) {
        const existingWithMr = existingForBatch.find((r) => r.mrNumber)
        if (mrNumber && existingWithMr && existingWithMr.mrNumber !== mrNumber) {
          throw new AppError(409, `Material requisition ${existingWithMr.mrNumber} already exists for batch ${batchKey}`)
        }
        if (!mrNumber && existingWithMr) {
          throw new AppError(409, `Material requisition ${existingWithMr.mrNumber} already exists for batch ${batchKey}`)
        }

        const existingByPart = new Map(
          existingForBatch.map((r) => [String(r.componentPartNo).toLowerCase(), r])
        )
        const toCreate = []
        const toUpdate = []
        for (const row of uniqueRows) {
          const hit = existingByPart.get(String(row.componentPartNo).toLowerCase())
          if (hit) toUpdate.push({ hit, row })
          else toCreate.push(row)
        }

        if (mrNumber && existingForBatch.every((r) => !r.mrNumber)) {
          return sequelize.transaction(async (tx) => {
            const locked = await MaterialRequirement.findOne({
              where: { mrNumber },
              lock: tx.LOCK.UPDATE,
              transaction: tx,
            })
            if (locked) throw new AppError(409, `MR Number "${mrNumber}" already exists`)
            const updated = []
            for (const { hit, row } of toUpdate) {
              await hit.update({
                mrNumber,
                workOrderId: row.workOrderId ?? hit.workOrderId,
                workOrderBatchNumber: row.workOrderBatchNumber ?? hit.workOrderBatchNumber,
                workOrderDate: row.workOrderDate ?? hit.workOrderDate,
                batchNumber: row.batchNumber ?? hit.batchNumber,
                quantityRequired: row.quantityRequired ?? hit.quantityRequired,
                quantityTotal: row.quantityTotal ?? hit.quantityTotal,
                unit: row.unit ?? hit.unit,
                componentPartName: row.componentPartName ?? hit.componentPartName,
                subAssemblyId: row.subAssemblyId ?? hit.subAssemblyId,
                subAssemblyCode: row.subAssemblyCode ?? hit.subAssemblyCode,
                subAssemblyName: row.subAssemblyName ?? hit.subAssemblyName,
                subAssemblyBreakdown: row.subAssemblyBreakdown ?? hit.subAssemblyBreakdown,
              }, { transaction: tx })
              updated.push(hit)
            }
            for (const row of toCreate) {
              try {
                updated.push(await MaterialRequirement.create({ ...row, mrNumber }, { transaction: tx }))
              } catch (err) {
                if (err?.name === 'SequelizeUniqueConstraintError') {
                  throw new AppError(409, 'Duplicate material requirement component detected')
                }
                throw err
              }
            }
            return updated
          })
        }

        if (toUpdate.length > 0 && !workOrderId) {
          const adopted = []
          for (const { hit, row } of toUpdate) {
            await hit.update({
              quantityRequired: row.quantityRequired ?? hit.quantityRequired,
              quantityTotal: row.quantityTotal ?? hit.quantityTotal,
              subAssemblyId: row.subAssemblyId ?? hit.subAssemblyId,
              subAssemblyCode: row.subAssemblyCode ?? hit.subAssemblyCode,
              subAssemblyName: row.subAssemblyName ?? hit.subAssemblyName,
              subAssemblyBreakdown: row.subAssemblyBreakdown ?? hit.subAssemblyBreakdown,
            })
            adopted.push(hit)
          }
          if (toCreate.length === 0) return adopted
          uniqueRows = toCreate
        } else if (toCreate.length === 0 && toUpdate.length > 0) {
          const adopted = []
          for (const { hit, row } of toUpdate) {
            if (mrNumber && !hit.mrNumber) {
              await hit.update({ mrNumber })
            }
            adopted.push(hit)
          }
          return adopted
        } else {
          uniqueRows = toCreate
        }
      }
    } else if (workOrderId) {
      const existingParts = await MaterialRequirement.findAll({
        where: { workOrderId, componentPartNo: { [Op.in]: uniqueRows.map((r) => r.componentPartNo) } },
        attributes: ['componentPartNo'],
      })
      if (existingParts.length > 0) {
        const already = new Set(existingParts.map((r) => String(r.componentPartNo).toLowerCase()))
        uniqueRows = uniqueRows.filter((r) => !already.has(String(r.componentPartNo).toLowerCase()))
        if (uniqueRows.length === 0) return []
      }
    } else if (batchKey && !mrNumber) {
      const existing = await MaterialRequirement.findOne({
        where: { [batchField]: batchKey, productPartNo: uniqueRows[0].productPartNo || null },
      })
      if (existing) return []
    }

    if (!mrNumber && uniqueRows.length > 0) {
      mrNumber = await this.nextMrId()
      uniqueRows = uniqueRows.map((r) => ({ ...r, mrNumber }))
    }

    if (mrNumber) {
      const existing = await MaterialRequirement.findOne({ where: { mrNumber } })
      if (existing) throw new AppError(409, `MR Number "${mrNumber}" already exists`)
    }

    const created = await sequelize.transaction(async (tx) => {
      if (mrNumber) {
        const locked = await MaterialRequirement.findOne({
          where: { mrNumber },
          lock: tx.LOCK.UPDATE,
          transaction: tx,
        })
        if (locked) throw new AppError(409, `MR Number "${mrNumber}" already exists`)
      }
      const out = []
      for (const row of uniqueRows) {
        try {
          out.push(await MaterialRequirement.create({ ...row, mrNumber: row.mrNumber || mrNumber }, { transaction: tx }))
        } catch (err) {
          if (err?.name === 'SequelizeUniqueConstraintError') {
            throw new AppError(409, 'Duplicate material requirement component detected')
          }
          throw err
        }
      }
      return out
    })
    return created
  }

  async findMaterialRequirementById(id) {
    const requirement = await MaterialRequirement.findByPk(id)
    if (!requirement) throw new NotFoundError('Material Requirement')
    return requirement
  }

  async updateMaterialRequirement(id, data) {
    const requirement = await this.findMaterialRequirementById(id)
    const previousWorkOrderId = requirement.workOrderId
    const previousPartNumber = requirement.componentPartNo
    const next = { ...data }
    const componentChanged = next.componentPartNo !== undefined && next.componentPartNo !== requirement.componentPartNo

    if (componentChanged && next.subAssemblyBreakdown === undefined) {
      const qtyPerProduct = roundQty(next.quantityRequired ?? requirement.quantityRequired)
      const qtyTotal = roundQty(next.quantityTotal ?? requirement.quantityTotal)
      Object.assign(next, {
        subAssemblyId: null,
        subAssemblyCode: null,
        subAssemblyName: 'Direct',
        subAssemblyBreakdown: [{
          subAssemblyId: null,
          code: null,
          name: 'Direct',
          qtyPerProduct,
          qtyTotal,
        }],
      })
    } else if (
      next.quantityRequired !== undefined &&
      next.subAssemblyBreakdown === undefined &&
      Array.isArray(requirement.subAssemblyBreakdown) &&
      requirement.subAssemblyBreakdown.length > 0
    ) {
      const oldRequired = num(requirement.quantityRequired)
      const newRequired = num(next.quantityRequired)
      const factor = oldRequired > 0 ? newRequired / oldRequired : 1
      next.subAssemblyBreakdown = requirement.subAssemblyBreakdown.map((entry) => ({
        ...entry,
        qtyPerProduct: roundQty(num(entry.qtyPerProduct) * factor),
        qtyTotal: roundQty(num(entry.qtyTotal) * factor),
      }))
    }

    await requirement.update(next)
    if (previousWorkOrderId && previousPartNumber &&
      (previousWorkOrderId !== requirement.workOrderId || previousPartNumber !== requirement.componentPartNo)) {
      await shortageService.evaluateWorkOrderPart(previousWorkOrderId, previousPartNumber)
        .catch((e) => console.error('[shortage] update previous pair:', e.message))
    }
    return requirement
  }

  async deleteMaterialRequirement(id) {
    const requirement = await this.findMaterialRequirementById(id)
    const workOrderId = requirement.workOrderId
    const partNumber = requirement.componentPartNo
    await requirement.destroy()
    if (workOrderId && partNumber) {
      await shortageService.evaluateWorkOrderPart(workOrderId, partNumber).catch((e) => console.error('[shortage] delete:', e.message))
    } else {
      await shortageService.deleteForRequirement(id).catch((e) => console.error('[shortage] delete:', e.message))
    }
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
    const { rows, count } = await RejectionReturn.findAndCountAll({ where, offset, limit: parseInt(limit), order: [['createdAt', 'DESC']] })
    return { data: rows, total: count, page: parseInt(page), limit: parseInt(limit) }
  }

  async createRejectionReturn(data) {
    const unit = await canonicalUnit({ partNo: data.partNumber, unit: data.unit })
    const rr = await RejectionReturn.create({ ...data, unit })
    return rr
  }

  async findRejectionReturnById(id) {
    const rr = await RejectionReturn.findByPk(id)
    if (!rr) throw new NotFoundError('Rejection Return')
    return rr
  }

  async updateRejectionReturn(id, data) {
    const rr = await this.findRejectionReturnById(id)
    const unit = data.partNumber || data.unit
      ? await canonicalUnit({ partNo: data.partNumber || rr.partNumber, unit: data.unit || rr.unit })
      : rr.unit
    await rr.update({ ...data, unit })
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

  /* ─────────── DASHBOARD STATS ─────────── */

  async getStats(query) {
    const { from, to, status, supplierId } = query
    const dateWhere = {}
    if (from || to) {
      dateWhere.createdAt = {}
      if (from) dateWhere.createdAt[Op.gte] = new Date(from)
      if (to) dateWhere.createdAt[Op.lte] = new Date(new Date(to).getTime() + 24 * 60 * 60 * 1000 - 1)
    }

    const poWhere = { ...dateWhere }
    if (status) poWhere.status = status
    if (supplierId) poWhere.supplierId = supplierId
    const inwardWhere = { ...dateWhere }
    if (supplierId) inwardWhere.supplierId = supplierId

    const [poRows, poStatusRows, poMonthRows, inwardRows, inwardMonthRows, lineRows, stockRows,
      mrOpen, mrStatusRows, mrMonthRows, issueCount, rrRows, vendorCount, quarantineRows, quarantineTotal, quarantineQty] = await Promise.all([
      PurchaseOrder.count({ where: poWhere }),
      PurchaseOrder.findAll({ attributes: ['status', [sequelize.fn('COUNT', sequelize.col('id')), 'count']], where: poWhere, group: ['status'], raw: true }),
      PurchaseOrder.findAll({ attributes: [[sequelize.fn('date_trunc', 'month', sequelize.col('created_at')), 'month'], [sequelize.fn('COUNT', sequelize.col('id')), 'count']], where: poWhere, group: [sequelize.fn('date_trunc', 'month', sequelize.col('created_at'))], raw: true }),
      PurchaseInward.count({ where: inwardWhere }),
      PurchaseInward.findAll({ attributes: [[sequelize.fn('date_trunc', 'month', sequelize.col('created_at')), 'month'], [sequelize.fn('COUNT', sequelize.col('id')), 'count']], where: inwardWhere, group: [sequelize.fn('date_trunc', 'month', sequelize.col('created_at'))], raw: true }),
      PurchaseInwardLine.findAll({ where: { inspectionStatus: { [Op.in]: ['passed', 'rejected', 'partial'] } }, attributes: ['inspectionStatus', 'partNumber', 'quantityRejected', 'quantityAccepted'], raw: true }),
      StockRegister.findAll({ attributes: ['partNumber', 'currentStock'], raw: true }),
      MaterialRequirement.count({ where: { ...dateWhere, status: { [Op.in]: ['Open', 'Partial'] } } }),
      MaterialRequirement.findAll({ attributes: ['status', [sequelize.fn('COUNT', sequelize.col('id')), 'count']], where: dateWhere, group: ['status'], raw: true }),
      MaterialRequirement.findAll({ attributes: [[sequelize.fn('date_trunc', 'month', sequelize.col('created_at')), 'month'], [sequelize.fn('COUNT', sequelize.col('id')), 'count']], where: dateWhere, group: [sequelize.fn('date_trunc', 'month', sequelize.col('created_at'))], raw: true }),
      MaterialIssue.count({ where: dateWhere }),
      RejectionReturn.findAll({ where: dateWhere, attributes: ['quantityRejected', 'returnStatus'], raw: true }),
      Supplier.count({ where: { isActive: true } }),
      Batch.findAll({ attributes: ['status', [sequelize.fn('COUNT', sequelize.col('id')), 'count']], group: ['status'], raw: true }),
      Batch.count({ where: { status: 'open' } }),
      Batch.sum('quantity', { where: { status: 'open' } }),
    ])

    const byStatus = (rows) => rows.map((r) => ({ status: r.status, count: Number(r.count) }))

    const rejectedQtyByPart = []
    const partQty = new Map()
    lineRows.forEach((l) => {
      const rejected = Number(l.quantityRejected) || 0
      if (rejected <= 0) return
      partQty.set(l.partNumber, (partQty.get(l.partNumber) || 0) + rejected)
    })
    Array.from(partQty.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8)
      .forEach(([partNumber, quantity]) => rejectedQtyByPart.push({ partNumber, quantity }))

    const inspectionStatus = { passed: 0, rejected: 0, partial: 0, pending: 0 }
    lineRows.forEach((l) => { inspectionStatus[l.inspectionStatus] = (inspectionStatus[l.inspectionStatus] || 0) + 1 })
    const pendingLines = await PurchaseInwardLine.count({ where: { inspectionStatus: 'pending' } })
    inspectionStatus.pending = pendingLines

    return {
      purchaseOrders: {
        total: poRows,
        byStatus: byStatus(poStatusRows),
        byMonth: poMonthRows.map((r) => ({ month: r.month, count: Number(r.count) })),
      },
      purchaseInwards: {
        total: inwardRows,
        byMonth: inwardMonthRows.map((r) => ({ month: r.month, count: Number(r.count) })),
      },
      inspection: { byStatus: inspectionStatus, rejectedQtyByPart },
      stock: { totalParts: stockRows.length, totalQuantity: stockRows.reduce((s, r) => s + (Number(r.currentStock) || 0), 0) },
      materialRequirements: { total: mrOpen + (mrStatusRows.find((r) => r.status === 'Issued')?.count || 0) + (mrStatusRows.find((r) => r.status === 'Closed')?.count || 0), open: mrOpen, byStatus: byStatus(mrStatusRows), byMonth: mrMonthRows.map((r) => ({ month: r.month, count: Number(r.count) })) },
      materialIssues: { total: issueCount },
      rejectionReturns: { total: rrRows.length, totalQuantityReturned: rrRows.reduce((s, r) => s + (Number(r.quantityRejected) || 0), 0) },
      vendors: { total: vendorCount },
      quarantine: { total: quarantineTotal, totalQuantity: Number(quarantineQty) || 0, byStatus: byStatus(quarantineRows) },
    }
  }
}

module.exports = { MaterialService, materialService: new MaterialService() }
