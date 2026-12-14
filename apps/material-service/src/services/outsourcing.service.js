const crypto = require('crypto')
const { Op } = require('sequelize')
const {
  OutsourcingOrder, OutsourcingOrderLine, OutsourcingOrderLineMaterial, OutsourcingOrderTermSelection,
  OutsourcingInward, OutsourcingInwardLine, PurchaseOrderTerm, StockRegister, sequelize,
} = require('../models')
const { AppError, NotFoundError, getPlantSqlFilter, decryptAssociations } = require('@aerospace/shared-utils')

const num = (value) => {
  const n = Number(value)
  return Number.isFinite(n) ? n : 0
}

const roundQty = (value) => Math.round(num(value) * 10000) / 10000

const RM_PICKLIST_PREFIX = 'RM-PL-'

function normalizeLineMaterials(materials) {
  if (!Array.isArray(materials)) return []
  return materials.map((material, index) => ({
    partId: material.partId || null,
    partNo: String(material.partNo || '').trim(),
    partName: material.partName || null,
    revision: material.revision || null,
    make: material.make ?? null,
    manufacturingNo: material.manufacturingNo ?? null,
    quantityRequired: roundQty(material.quantityRequired),
    unit: String(material.unit || '').trim(),
    sequenceNo: Number.isInteger(Number(material.sequenceNo)) ? Number(material.sequenceNo) : index,
  }))
}

function makeText(make) {
  if (!make) return ''
  if (Array.isArray(make)) {
    return make.map((entry) => (
      typeof entry === 'string' ? entry : [entry?.name, entry?.partNumber].filter(Boolean).join(' ')
    )).join(' ')
  }
  if (typeof make === 'object') return Object.values(make).filter(Boolean).join(' ')
  return String(make)
}

function normalizeUuidList(values) {
  const source = Array.isArray(values) ? values : [values]
  return [...new Set(
    source
      .map((value) => String(value || '').trim())
      .filter((value) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value))
  )]
}

class OutsourcingService {
  async _canonicalSubAssemblyUnit(line, transaction) {
    const partId = line.subAssemblyId || null
    const code = String(line.subAssemblyCode || '').trim()
    if (!partId && !code) return null
    const rows = await sequelize.query(
      `SELECT unit FROM parts
       WHERE deleted_at IS NULL
         AND (${partId ? 'id = :partId' : 'part_no = :code'})
       LIMIT 1`,
      {
        replacements: partId ? { partId } : { code },
        type: sequelize.QueryTypes.SELECT,
        transaction,
      }
    )
    const canonical = rows[0]?.unit || null
    const requested = String(line.unit || '').trim()
    if (canonical && requested && requested !== canonical) {
      throw new AppError(400, `Unit ${requested} does not match the part unit ${canonical} for ${code || partId}`)
    }
    return canonical
  }

  async _attachDeliveryInfo(order) {
    const json = order.toJSON ? order.toJSON() : order
    const lines = json.lines || []
    if (!lines.length) return { ...json, deliveryStatus: 'open' }

    const lineIds = lines.map((line) => line.id)
    const plantScope = getPlantSqlFilter('oi.plant_id')
    const agg = await sequelize.query(
      `SELECT oil.outsourcing_order_line_id AS "lineId",
              COALESCE(SUM(oil.quantity_received), 0) AS received,
              COALESCE(SUM(oil.quantity_rejected), 0) AS rejected
       FROM outsourcing_inward_lines oil
       JOIN outsourcing_inwards oi ON oi.id = oil.outsourcing_inward_id
       WHERE oil.outsourcing_order_line_id IN (:lineIds)
         AND oi.deleted_at IS NULL
         AND oil.deleted_at IS NULL${plantScope.clause}
       GROUP BY oil.outsourcing_order_line_id`,
      { replacements: { lineIds, ...plantScope.replacements }, type: sequelize.QueryTypes.SELECT }
    )

    const byLine = {}
    for (const row of agg) {
      byLine[row.lineId] = { received: num(row.received), rejected: num(row.rejected) }
    }

    const enriched = lines.map((line) => {
      const received = byLine[line.id]?.received || 0
      const rejected = byLine[line.id]?.rejected || 0
      const ordered = num(line.quantity)
      const pending = Math.max(0, ordered - received + rejected)
      const materials = (Array.isArray(line.materials) ? line.materials : [])
        .map((material) => {
          const quantityRequired = roundQty(material.quantityRequired)
          return {
            ...material,
            quantityRequired,
            quantityTotal: roundQty(quantityRequired * ordered),
          }
        })
        .sort((a, b) => num(a.sequenceNo) - num(b.sequenceNo))
      return {
        ...line,
        materials,
        rmLineCount: materials.length,
        rmTotalQty: roundQty(materials.reduce((sum, material) => sum + num(material.quantityTotal), 0)),
        received,
        rejected,
        pending,
        fullyDelivered: ordered - received + rejected <= 0,
      }
    })

    const deliveryStatus = enriched.every((line) => line.fullyDelivered)
      ? 'complete'
      : enriched.some((line) => line.received > 0) ? 'partial' : 'open'

    return { ...json, lines: enriched, deliveryStatus }
  }

  async _generateRmPicklistNumber(transaction) {
    for (let attempt = 0; attempt < 20; attempt += 1) {
      const candidate = `${RM_PICKLIST_PREFIX}${crypto.randomInt(100000, 1000000)}`
      const exists = await OutsourcingOrder.count({
        where: { rmPicklistNumber: candidate },
        transaction,
        paranoid: false,
      })
      if (!exists) return candidate
    }
    throw new AppError(500, 'Unable to generate a unique RM picklist number')
  }

  async _createOrderLines(items, outsourcingOrderId, transaction) {
    for (const item of items || []) {
      const { materials, ...line } = item
      const createdLine = await OutsourcingOrderLine.create(
        { ...line, outsourcingOrderId },
        { transaction }
      )
      const rows = normalizeLineMaterials(materials)
      if (rows.length) {
        await OutsourcingOrderLineMaterial.bulkCreate(
          rows.map((material) => ({ ...material, outsourcingOrderLineId: createdLine.id })),
          { transaction }
        )
      }
    }
  }

  async findAllOutsourcingOrders(query) {
    const { search, supplierId, status, startDate, endDate, page = 1, limit = 50 } = query
    const where = {}
    if (search) where.outsourcingPoNumber = { [Op.iLike]: `%${search}%` }
    if (supplierId) where.supplierId = supplierId
    if (status) where.status = status
    if (startDate || endDate) {
      where.poDate = {}
      if (startDate) where.poDate[Op.gte] = startDate
      if (endDate) where.poDate[Op.lte] = endDate
    }

    const offset = (page - 1) * limit
    const { rows, count } = await OutsourcingOrder.findAndCountAll({
      where,
      offset,
      limit: parseInt(limit),
      order: [['createdAt', 'DESC']],
      include: [
        { association: 'supplier', attributes: ['id', 'name', 'code'] },
        { association: 'lines', include: [{ association: 'materials' }] },
        { association: 'termSelections' },
      ],
    })
    await decryptAssociations(rows)

    const data = []
    for (const row of rows) {
      try {
        data.push(await this._attachDeliveryInfo(row))
      } catch (err) {
        data.push({ ...row.toJSON(), deliveryStatus: 'open' })
      }
    }
    return { data, total: count, page: parseInt(page), limit: parseInt(limit) }
  }

  async _getWorkOrdersForProductKeys(keys) {
    const productKeys = [...new Set(keys.map((key) => String(key || '').trim()).filter(Boolean))]
    if (!productKeys.length) return []
    const plantScope = getPlantSqlFilter('wo.plant_id')
    return sequelize.query(
      `SELECT wo.id,
              wo.product_id AS "productId",
              wo.work_order_batch_number AS "workOrderBatchNumber",
              wo.work_order_date AS "workOrderDate",
              wo.part_number_name AS "partNumberName",
              wo.revision,
              wo.quantity,
              wo.delivery_date AS "deliveryDate"
       FROM work_orders wo
       WHERE wo.deleted_at IS NULL
         AND wo.product_id IN (:productKeys)${plantScope.clause}
       ORDER BY wo.work_order_date DESC NULLS LAST, wo.created_at DESC`,
      {
        replacements: { productKeys, ...plantScope.replacements },
        type: sequelize.QueryTypes.SELECT,
      }
    )
  }

  async findOutsourcingRmPicklist(query) {
    const { search, supplierId, startDate, endDate } = query
    const page = Math.max(1, parseInt(query.page) || 1)
    const limit = Math.min(200, Math.max(1, parseInt(query.limit) || 50))
    const where = { status: 'approved' }
    if (supplierId) where.supplierId = supplierId
    if (startDate || endDate) {
      where.poDate = {}
      if (startDate) where.poDate[Op.gte] = startDate
      if (endDate) where.poDate[Op.lte] = endDate
    }

    const rows = await OutsourcingOrder.findAll({
      where,
      order: [['poDate', 'DESC NULLS LAST'], ['createdAt', 'DESC']],
      include: [
        { association: 'supplier', attributes: ['id', 'name', 'code'] },
        { association: 'lines', include: [{ association: 'materials' }] },
      ],
    })
    await decryptAssociations(rows)

    const data = []
    const productKeys = []
    for (const row of rows) {
      const order = await this._attachDeliveryInfo(row)
      for (const line of order.lines) {
        if (line.productId) productKeys.push(line.productId)
        if (line.productNo) productKeys.push(line.productNo)
      }
      data.push(order)
    }

    const workOrders = await this._getWorkOrdersForProductKeys(productKeys)
    for (const order of data) {
      for (const line of order.lines) {
        const keys = [line.productId, line.productNo].map((key) => String(key || '')).filter(Boolean)
        const seen = new Set()
        line.workOrders = workOrders.filter((workOrder) => {
          const productId = String(workOrder.productId || '')
          const partNumberName = String(workOrder.partNumberName || '')
          const matchesProduct = keys.includes(productId)
            || keys.some((key) => partNumberName === key || partNumberName.startsWith(`${key} `) || partNumberName.startsWith(`${key} - `) || partNumberName.startsWith(`${key}/`))
          if (!matchesProduct || seen.has(workOrder.id)) return false
          seen.add(workOrder.id)
          return true
        })
      }
    }

    const q = String(search || '').trim().toLowerCase()
    const filtered = q
      ? data.filter((order) => {
          const haystack = [
            order.outsourcingPoNumber,
            order.rmPicklistNumber,
            order.supplier?.name,
            ...order.lines.flatMap((line) => [
              line.productNo,
              line.productName,
              line.subAssemblyCode,
              line.subAssemblyName,
              ...line.materials.flatMap((material) => [
                material.partNo,
                material.partName,
                material.revision,
                makeText(material.make),
                makeText(material.manufacturingNo),
              ]),
              ...line.workOrders.map((workOrder) => workOrder.workOrderBatchNumber),
            ]),
          ].filter(Boolean).join(' ').toLowerCase()
          return haystack.includes(q)
        })
      : data

    const offset = (page - 1) * limit
    return {
      data: filtered.slice(offset, offset + limit),
      total: filtered.length,
      page,
      limit,
    }
  }

  async createOutsourcingOrder(data) {
    const { items, termIds, ...header } = data
    if (header.poDate === '') header.poDate = null
    if (header.supplierReferenceDate === '') header.supplierReferenceDate = null
    if (header.requiredDate === '') header.requiredDate = null
    if (header.notLaterDate === '') header.notLaterDate = null

    const created = await sequelize.transaction(async (tx) => {
      if (termIds && termIds.length) {
        const validTerms = await PurchaseOrderTerm.findAll({ where: { id: { [Op.in]: termIds } }, transaction: tx })
        if (validTerms.length !== termIds.length) throw new AppError(400, 'Invalid term IDs')
      }

      const rmPicklistNumber = await this._generateRmPicklistNumber(tx)
      const order = await OutsourcingOrder.create({ ...header, rmPicklistNumber }, { transaction: tx })
      await this._createOrderLines(items, order.id, tx)
      if (termIds && termIds.length) {
        await OutsourcingOrderTermSelection.bulkCreate(
          termIds.map((termId) => ({ outsourcingOrderId: order.id, termId, isChecked: true })),
          { transaction: tx }
        )
      }

      const loaded = await OutsourcingOrder.findByPk(order.id, {
        transaction: tx,
        include: [
          { association: 'lines', include: [{ association: 'materials' }] },
          { association: 'termSelections' },
        ],
      })
      await decryptAssociations(loaded)
      return loaded
    })

    return this.findOutsourcingOrderById(created.id)
  }

  async _findInstance(id) {
    const order = await OutsourcingOrder.findByPk(id, {
      include: [
        { association: 'supplier', attributes: ['id', 'name', 'code'] },
        { association: 'lines', include: [{ association: 'materials' }] },
        { association: 'termSelections', include: [{ association: 'term' }] },
      ],
    })
    if (!order) throw new NotFoundError('Outsourcing Order')
    await decryptAssociations(order)
    return order
  }

  async findOutsourcingOrderById(id) {
    return this._attachDeliveryInfo(await this._findInstance(id))
  }

  async updateOutsourcingOrder(id, data) {
    const { items, termIds, ...header } = data
    const order = await this._findInstance(id)
    if (order.status !== 'draft') throw new AppError(400, 'Only draft outsourcing orders can be edited')
    if (header.poDate === '') header.poDate = null
    if (header.supplierReferenceDate === '') header.supplierReferenceDate = null
    if (header.requiredDate === '') header.requiredDate = null
    if (header.notLaterDate === '') header.notLaterDate = null

    await sequelize.transaction(async (tx) => {
      await order.update(header, { transaction: tx })
      if (items) {
        const existingLines = await OutsourcingOrderLine.findAll({
          where: { outsourcingOrderId: id },
          attributes: ['id'],
          transaction: tx,
        })
        const existingIds = existingLines.map((line) => line.id)
        if (existingIds.length) {
          await OutsourcingOrderLineMaterial.destroy({
            where: { outsourcingOrderLineId: { [Op.in]: existingIds } },
            transaction: tx,
          })
        }
        await OutsourcingOrderLine.destroy({ where: { outsourcingOrderId: id }, transaction: tx })
        await this._createOrderLines(items, id, tx)
      }
      if (termIds) {
        await OutsourcingOrderTermSelection.destroy({ where: { outsourcingOrderId: id }, transaction: tx })
        await OutsourcingOrderTermSelection.bulkCreate(
          termIds.map((termId) => ({ outsourcingOrderId: id, termId, isChecked: true })),
          { transaction: tx }
        )
      }
    })

    return this.findOutsourcingOrderById(id)
  }

  async acceptOutsourcingOrder(id) {
    const order = await this._findInstance(id)
    if (order.status !== 'draft') throw new AppError(400, 'Only draft outsourcing orders can be accepted')
    const rmPicklistNumber = order.rmPicklistNumber || await this._generateRmPicklistNumber()
    await order.update({ status: 'approved', rmPicklistNumber })
    return this.findOutsourcingOrderById(id)
  }

  async deleteOutsourcingOrder(id) {
    const order = await this._findInstance(id)
    if (order.status !== 'draft') throw new AppError(400, 'Only draft outsourcing orders can be deleted')
    await order.destroy()
    return { id }
  }

  async getLastOutsourcingPurchases(subAssemblyIds, { excludeOrderId = null } = {}) {
    const ids = normalizeUuidList(subAssemblyIds)
    if (!ids.length) return []

    const excludeClause = excludeOrderId ? 'AND oo.id <> :excludeOrderId' : ''
    const plantScope = getPlantSqlFilter('oo.plant_id')
    const rows = await sequelize.query(
      `SELECT DISTINCT ON (ool.sub_assembly_id)
              ool.sub_assembly_id AS "subAssemblyId",
              ool.sub_assembly_code AS "subAssemblyCode",
              ool.sub_assembly_name AS "subAssemblyName",
              oo.id AS "outsourcingOrderId",
              oo.outsourcing_po_number AS "outsourcingPoNumber",
              oo.po_date AS "poDate",
              ool.unit_price AS "unitPrice",
              ool.unit,
              ool.discount
       FROM outsourcing_order_lines ool
       JOIN outsourcing_orders oo ON oo.id = ool.outsourcing_order_id
       WHERE oo.deleted_at IS NULL
         AND ool.deleted_at IS NULL
         AND oo.status IN ('approved', 'closed')
         AND ool.sub_assembly_id IN (:ids)
         ${excludeClause}${plantScope.clause}
       ORDER BY ool.sub_assembly_id, oo.po_date DESC NULLS LAST, oo.created_at DESC, ool.created_at DESC`,
      {
        replacements: {
          ids,
          ...(excludeOrderId ? { excludeOrderId } : {}),
          ...plantScope.replacements,
        },
        type: sequelize.QueryTypes.SELECT,
      }
    )

    return rows.map((row) => ({
      subAssemblyId: row.subAssemblyId,
      subAssemblyCode: row.subAssemblyCode,
      subAssemblyName: row.subAssemblyName,
      outsourcingOrderId: row.outsourcingOrderId,
      outsourcingPoNumber: row.outsourcingPoNumber,
      poDate: row.poDate,
      unitPrice: row.unitPrice == null ? null : Number(row.unitPrice),
      unit: row.unit || null,
      discount: row.discount == null ? null : Number(row.discount),
    }))
  }

  async findAllOutsourcingInwards(query) {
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
    const { rows, count } = await OutsourcingInward.findAndCountAll({
      where,
      offset,
      limit: parseInt(limit),
      order: [['createdAt', 'DESC']],
      include: [{ association: 'lines' }],
    })
    await decryptAssociations(rows)
    return { data: rows, total: count, page: parseInt(page), limit: parseInt(limit) }
  }

  async findOutsourcingInwardById(id) {
    const inward = await OutsourcingInward.findByPk(id, {
      include: [{ association: 'lines' }, { association: 'outsourcingOrder' }],
    })
    if (!inward) throw new NotFoundError('Outsourcing Inward')
    await decryptAssociations(inward)
    return inward
  }

  async createOutsourcingInward(data) {
    const { lines, ...header } = data
    if (header.dcDate === '' || header.dcDate === undefined) header.dcDate = null

    const result = await sequelize.transaction(async (tx) => {
      const inward = await OutsourcingInward.create(header, { transaction: tx })
      if (lines && lines.length) {
        const lineData = []
        for (const line of lines) {
          lineData.push(await this.linkInwardLine(line, header.outsourcingOrderId, inward.id, tx))
        }
        await this.validateOverReceiving(lineData, inward.id, tx)
        await OutsourcingInwardLine.bulkCreate(lineData, { transaction: tx })
      }
      return OutsourcingInward.findByPk(inward.id, { transaction: tx, include: [{ association: 'lines' }] })
    })

    return this.findOutsourcingInwardById(result.id)
  }

  async linkInwardLine(line, outsourcingOrderId, outsourcingInwardId, transaction) {
    const prepared = { ...line, outsourcingInwardId }
    if (prepared.requiredDate === '' || prepared.requiredDate === undefined) prepared.requiredDate = null

    const orderLine = await OutsourcingOrderLine.findByPk(prepared.outsourcingOrderLineId)
    if (!orderLine) throw new NotFoundError('Outsourcing Order Line')
    if (String(orderLine.outsourcingOrderId) !== String(outsourcingOrderId)) {
      throw new AppError(400, 'Selected line does not belong to the outsourcing order')
    }

    if (prepared.quantityOrdered == null) prepared.quantityOrdered = orderLine.quantity
    const canonicalUnit = await this._canonicalSubAssemblyUnit({
      ...prepared,
      subAssemblyId: prepared.subAssemblyId || orderLine.subAssemblyId,
      subAssemblyCode: prepared.subAssemblyCode || orderLine.subAssemblyCode,
    }, transaction)
    if (!prepared.unit) prepared.unit = canonicalUnit || orderLine.unit
    if (!prepared.description) prepared.description = orderLine.description
    if (!prepared.revision) prepared.revision = orderLine.revision
    if (!prepared.productId) prepared.productId = orderLine.productId
    if (!prepared.productNo) prepared.productNo = orderLine.productNo
    if (!prepared.productName) prepared.productName = orderLine.productName
    if (!prepared.subAssemblyId) prepared.subAssemblyId = orderLine.subAssemblyId
    if (!prepared.subAssemblyCode) prepared.subAssemblyCode = orderLine.subAssemblyCode
    if (!prepared.subAssemblyName) prepared.subAssemblyName = orderLine.subAssemblyName

    return prepared
  }

  async validateOverReceiving(lineData, excludeInwardId, tx) {
    const lineIds = lineData.map((line) => line.outsourcingOrderLineId).filter(Boolean)
    if (!lineIds.length) return

    const plantScope = getPlantSqlFilter('oi.plant_id')
    const agg = await sequelize.query(
      `SELECT oil.outsourcing_order_line_id AS "lineId",
              COALESCE(SUM(oil.quantity_received), 0) AS received,
              COALESCE(SUM(oil.quantity_rejected), 0) AS rejected
       FROM outsourcing_inward_lines oil
       JOIN outsourcing_inwards oi ON oi.id = oil.outsourcing_inward_id
       WHERE oil.outsourcing_order_line_id IN (:lineIds)
         AND oi.deleted_at IS NULL
         AND oil.deleted_at IS NULL
         AND oi.id != :excludeId${plantScope.clause}
       GROUP BY oil.outsourcing_order_line_id`,
      {
        replacements: {
          lineIds,
          excludeId: excludeInwardId || '00000000-0000-0000-0000-000000000000',
          ...plantScope.replacements,
        },
        type: sequelize.QueryTypes.SELECT,
        transaction: tx,
      }
    )

    const receivedMap = {}
    for (const row of agg) {
      receivedMap[row.lineId] = { received: num(row.received), rejected: num(row.rejected) }
    }

    for (const line of lineData) {
      const already = receivedMap[line.outsourcingOrderLineId]?.received || 0
      const alreadyRejected = receivedMap[line.outsourcingOrderLineId]?.rejected || 0
      const receiving = num(line.quantityReceived)
      const orderLine = await OutsourcingOrderLine.findByPk(line.outsourcingOrderLineId, { transaction: tx })
      if (!orderLine) continue
      const ordered = num(orderLine.quantity)
      const netReceived = already - alreadyRejected
      if (netReceived + receiving > ordered) {
        const item = line.subAssemblyCode || orderLine.subAssemblyCode || 'unknown'
        const pending = Math.max(0, ordered - netReceived)
        throw new AppError(
          400,
          `Over-receiving not allowed for ${item}: ordered ${roundQty(ordered)}, received ${roundQty(already)}, rejected ${roundQty(alreadyRejected)}, pending ${roundQty(pending)}, trying to receive ${roundQty(receiving)}`
        )
      }
    }
  }

  async updateOutsourcingInward(id, data) {
    const { lines, ...header } = data
    const inward = await this.findOutsourcingInwardById(id)
    if (inward.status === 'closed') throw new AppError(400, 'Cannot update a closed outsourcing inward')
    if (header.dcDate === '') header.dcDate = null
    const orderId = header.outsourcingOrderId || inward.outsourcingOrderId

    await sequelize.transaction(async (tx) => {
      await inward.update(header, { transaction: tx })
      if (lines && lines.length) {
        await OutsourcingInwardLine.destroy({ where: { outsourcingInwardId: id }, transaction: tx })
        const lineData = []
        for (const line of lines) {
          lineData.push(await this.linkInwardLine(line, orderId, id, tx))
        }
        await this.validateOverReceiving(lineData, id, tx)
        await OutsourcingInwardLine.bulkCreate(lineData, { transaction: tx })
      }
    })

    return this.findOutsourcingInwardById(id)
  }

  async _applySubAssemblyStockDelta(line, delta, transaction) {
    if (!delta) return null
    const code = String(line.subAssemblyCode || '').trim()
    if (!code) throw new AppError(400, 'Sub Assy code is required to post accepted quantity to stock')
    const canonicalUnit = await this._canonicalSubAssemblyUnit(line, transaction)
    const lineUnit = canonicalUnit || line.unit || null
    const [entry] = await StockRegister.findOrCreate({
      where: { partNumber: code, make: null, manufacturer: null },
      defaults: {
        partNumber: code,
        description: line.subAssemblyName || line.description || code,
        unit: lineUnit,
        currentStock: 0,
        make: null,
        manufacturer: null,
      },
      transaction,
    })
    if (entry.unit && lineUnit && entry.unit !== lineUnit) {
      throw new AppError(400, `Unit ${lineUnit} does not match the stock unit ${entry.unit} for ${code}`)
    }
    const nextStock = roundQty(num(entry.currentStock) + delta)
    if (nextStock < 0) {
      throw new AppError(400, `Insufficient stock for ${code} to apply inspection correction`)
    }
    await entry.update({
      currentStock: nextStock,
      description: entry.description || line.subAssemblyName || line.description || code,
      unit: entry.unit || lineUnit,
      lastUpdated: new Date(),
    }, { transaction })
    return entry
  }

  async inspectOutsourcingInward(id, data) {
    const inward = await this.findOutsourcingInwardById(id)
    if (!inward.lines || !inward.lines.length) throw new AppError(400, 'No lines on this outsourcing inward')
    await sequelize.transaction(async (tx) => {
      for (const item of data.lines) {
        const line = await OutsourcingInwardLine.findByPk(item.outsourcingInwardLineId, {
          transaction: tx,
          lock: tx.LOCK.UPDATE,
        })
        if (!line || line.outsourcingInwardId !== id) throw new NotFoundError('Outsourcing Inward Line')
        const received = num(line.quantityReceived)
        const accepted = num(item.quantityAccepted)
        const rejected = num(item.quantityRejected)
        if (accepted + rejected > received) {
          throw new AppError(400, `Accepted + rejected (${roundQty(accepted + rejected)}) cannot exceed received (${roundQty(received)})`)
        }
        const status = rejected === 0 ? 'passed' : accepted === 0 ? 'rejected' : 'partial'
        const previousAccepted = num(line.quantityAccepted)
        await line.update({
          inspectionStatus: status,
          quantityAccepted: accepted,
          quantityRejected: rejected,
          rejectionReason: item.rejectionReason || null,
          inspectedBy: data.inspectedBy,
          inspectedAt: new Date(),
        }, { transaction: tx })
        await this._applySubAssemblyStockDelta(line, roundQty(accepted - previousAccepted), tx)
      }
    })
    return this.findOutsourcingInwardById(id)
  }

  async deleteOutsourcingInward(id) {
    const inward = await this.findOutsourcingInwardById(id)
    await inward.destroy()
    return { id }
  }
}

const outsourcingService = new OutsourcingService()

module.exports = { OutsourcingService, outsourcingService }
