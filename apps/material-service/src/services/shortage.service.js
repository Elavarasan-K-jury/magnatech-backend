'use strict'

const { Op } = require('sequelize')
const { notifyInApp } = require('@aerospace/shared-utils')
const { StockShortage, StockRegister, MaterialRequirement, sequelize } = require('../models')
const { purchaseHistoryService } = require('./purchase-history.service')

const SHORTAGE_LINK = '/dashboard/material-management/shortage-stock'
const PROCUREMENT_ROLE = 'procurement-officer'
const FLOOR_ROLE = 'shop-floor-supervisor'
const TERMINAL_REQ_STATUSES = ['Issued', 'Cancelled', 'Canceled', 'Closed']

function notifyProcurement(eventKey, title, body, data = {}) {
  notifyInApp({ eventKey, title, body, link: SHORTAGE_LINK, data, target: { role: PROCUREMENT_ROLE } })
}

function qty(n) {
  const v = Number(n) || 0
  return Number.isInteger(v) ? String(v) : v.toFixed(2).replace(/\.00$/, '')
}

function pairKey(workOrderId, partNumber) {
  return `${workOrderId}::${String(partNumber || '').trim().toLowerCase()}`
}

function requiredQty(req) {
  return Number(req.quantityTotal ?? req.quantityRequired) || 0
}

function toQty(value) {
  const n = Number(value)
  return Number.isFinite(n) ? Math.round(n * 10000) / 10000 : 0
}

function productPartKey(value) {
  return String(value || '').split(' - ')[0].trim().toLowerCase()
}

function allocateShortage(shortage, quantities) {
  const pending = toQty(Math.max(0, Number(shortage) || 0))
  if (quantities.length <= 1) return [pending]
  const totalQty = quantities.reduce((sum, value) => sum + (Number(value) || 0), 0)
  if (totalQty <= 0) {
    const result = quantities.map(() => 0)
    result[result.length - 1] = pending
    return result
  }

  const wholeShortage = Math.round(pending)
  if (Math.abs(pending - wholeShortage) < 1e-9) {
    const raw = quantities.map((value) => (wholeShortage * value) / totalQty)
    const result = raw.map((value) => Math.floor(value))
    const remaining = wholeShortage - result.reduce((sum, value) => sum + value, 0)
    const order = raw
      .map((value, index) => ({ index, fraction: value - Math.floor(value) }))
      .sort((a, b) => b.fraction - a.fraction)
    for (let i = 0; i < remaining; i += 1) result[order[i % order.length].index] += 1
    return result.map((value) => toQty(value))
  }

  let allocated = 0
  return quantities.map((value, index) => {
    const share = index === quantities.length - 1
      ? toQty(Math.max(0, pending - allocated))
      : toQty(pending * (value / totalQty))
    allocated = toQty(allocated + share)
    return share
  })
}

function requirementBreakdown(req) {
  if (Array.isArray(req.subAssemblyBreakdown) && req.subAssemblyBreakdown.length > 0) {
    return req.subAssemblyBreakdown.map((entry) => ({
      subAssemblyId: entry.subAssemblyId || null,
      code: entry.code || entry.subAssemblyCode || null,
      name: entry.name || entry.subAssemblyName || 'Direct',
      qtyPerProduct: toQty(entry.qtyPerProduct ?? entry.quantityRequired),
      qtyTotal: toQty(entry.qtyTotal ?? entry.quantityTotal),
      subAssemblyQtyPerProduct: entry.subAssemblyQtyPerProduct != null ? toQty(entry.subAssemblyQtyPerProduct) : null,
      subAssemblyQtyTotal: entry.subAssemblyQtyTotal != null ? toQty(entry.subAssemblyQtyTotal) : null,
    }))
  }
  return [{
    subAssemblyId: req.subAssemblyId || null,
    code: req.subAssemblyCode || null,
    name: req.subAssemblyName || 'Direct',
    qtyPerProduct: toQty(req.quantityRequired),
    qtyTotal: toQty(req.quantityTotal),
    subAssemblyQtyPerProduct: null,
    subAssemblyQtyTotal: null,
  }]
}

function mergeRequirementBreakdown(requirements) {
  const merged = []
  const index = new Map()
  for (const req of requirements) {
    for (const entry of requirementBreakdown(req)) {
      const key = entry.subAssemblyId
        ? `id:${entry.subAssemblyId}`
        : `name:${(entry.code || '').toLowerCase()}|${String(entry.name || '').toLowerCase()}`
      if (!index.has(key)) {
        const copy = { ...entry }
        index.set(key, copy)
        merged.push(copy)
        continue
      }
      const target = index.get(key)
      target.qtyPerProduct = toQty(target.qtyPerProduct + entry.qtyPerProduct)
      target.qtyTotal = toQty(target.qtyTotal + entry.qtyTotal)
      if (entry.subAssemblyQtyPerProduct != null && target.subAssemblyQtyPerProduct == null) {
        target.subAssemblyQtyPerProduct = entry.subAssemblyQtyPerProduct
      }
      if (entry.subAssemblyQtyTotal != null) {
        target.subAssemblyQtyTotal = toQty((target.subAssemblyQtyTotal || 0) + entry.subAssemblyQtyTotal)
      }
    }
  }
  return merged
}

function shortageDisplay(requirements) {
  const breakdown = mergeRequirementBreakdown(requirements)
  const names = [...new Set(breakdown.map((entry) => entry.name).filter(Boolean))]
  const codes = [...new Set(breakdown.map((entry) => entry.code).filter(Boolean))]
  const product = requirements.find((req) => req.productPartNo || req.productPartName) || null
  return {
    productPartNo: product?.productPartNo || null,
    productPartName: product?.productPartName || null,
    subAssemblyCode: codes.join(', ') || null,
    subAssemblyName: names.join(', ') || null,
    subAssemblyBreakdown: breakdown.length ? breakdown : null,
  }
}

class ShortageService {
  async _partUnitMap(parts) {
    const unique = [...new Set(parts.map((p) => String(p || '').trim()).filter(Boolean))]
    const map = new Map()
    if (!unique.length) return map
    const [rows] = await sequelize.query(`
      SELECT part_no, unit
      FROM parts
      WHERE deleted_at IS NULL
        AND LOWER(part_no) IN (:parts)
    `, { replacements: { parts: unique.map((p) => p.toLowerCase()) } })
    for (const row of rows || []) {
      if (row.unit) map.set(String(row.part_no).toLowerCase(), row.unit)
    }
    return map
  }

  async _stockMap(parts) {
    const unique = [...new Set(parts.map((p) => String(p || '').trim()).filter(Boolean))]
    const map = new Map()
    if (!unique.length) return map
    const rows = await StockRegister.findAll({
      attributes: ['partNumber', 'currentStock', 'unit'],
      where: { partNumber: { [Op.in]: unique } },
      paranoid: true,
    })
    for (const r of rows) {
      const key = String(r.partNumber).toLowerCase()
      const unit = String(r.unit || '').toLowerCase()
      const byUnit = map.get(key) || new Map()
      byUnit.set(unit, (byUnit.get(unit) || 0) + (Number(r.currentStock) || 0))
      map.set(key, byUnit)
    }
    return map
  }

  async _stockFor(part, unit = null) {
    const key = String(part).toLowerCase()
    const map = await this._stockMap([part])
    const byUnit = map.get(key)
    if (!byUnit) return 0
    let target = String(unit || '').toLowerCase()
    if (!target) {
      const partUnits = await this._partUnitMap([part])
      target = String(partUnits.get(key) || '').toLowerCase()
    }
    if (!target) return byUnit.size === 1 ? [...byUnit.values()][0] : 0
    return byUnit.get(target) || 0
  }

  _poKey(plantId, partNumber, unit) {
    return `${String(plantId || '')}::${String(partNumber || '').trim().toLowerCase()}::${String(unit || '').trim().toLowerCase()}`
  }

  async _poPendingMap(parts) {
    const unique = [...new Set(parts.map((p) => String(p || '').trim().toLowerCase()).filter(Boolean))]
    const map = new Map()
    if (!unique.length) return map
    const [rows] = await sequelize.query(`
      SELECT pol.plant_id AS "plantId",
             LOWER(TRIM(pol.part_number)) AS "partKey",
             LOWER(TRIM(COALESCE(pol.unit, ''))) AS "unitKey",
             SUM(GREATEST(pol.quantity - COALESCE(pil.received, 0) + COALESCE(pil.rejected, 0), 0)) AS pending,
             (ARRAY_AGG(po.id ORDER BY po.created_at DESC))[1] AS "poId",
             (ARRAY_AGG(po.po_number ORDER BY po.created_at DESC))[1] AS "poNumber"
      FROM purchase_order_lines pol
      JOIN purchase_orders po ON po.id = pol.purchase_order_id
      LEFT JOIN (
        SELECT purchase_order_line_id,
               SUM(quantity_received) AS received,
               SUM(quantity_rejected) AS rejected
        FROM purchase_inward_lines
        WHERE deleted_at IS NULL
        GROUP BY purchase_order_line_id
      ) pil ON pil.purchase_order_line_id = pol.id
      WHERE po.deleted_at IS NULL
        AND pol.deleted_at IS NULL
        AND po.status IN ('approved', 'closed')
        AND LOWER(TRIM(pol.part_number)) IN (:parts)
      GROUP BY pol.plant_id, LOWER(TRIM(pol.part_number)), LOWER(TRIM(COALESCE(pol.unit, '')))
    `, { replacements: { parts: unique } })
    for (const row of rows || []) {
      map.set(
        this._poKey(row.plantId, row.partKey, row.unitKey),
        { pending: toQty(row.pending), poId: row.poId || null, poNumber: row.poNumber || null }
      )
    }
    return map
  }

  async _refreshPoStatuses(rows, { linkPo = null } = {}) {
    const active = (rows || []).filter((row) => row.status === 'open' || row.status === 'po_created')
    if (!active.length) return
    const [poPending, partUnits] = await Promise.all([
      this._poPendingMap(active.map((row) => row.partNumber)),
      this._partUnitMap(active.map((row) => row.partNumber)),
    ])
    const shortageTotals = new Map()
    const keys = new Map()
    for (const row of active) {
      const partKey = String(row.partNumber || '').trim().toLowerCase()
      const unit = row.unit || partUnits.get(partKey) || ''
      const key = this._poKey(row.plantId, row.partNumber, unit)
      keys.set(row.id, key)
      shortageTotals.set(key, toQty((shortageTotals.get(key) || 0) + toQty(row.pendingQty)))
    }
    for (const row of active) {
      const key = keys.get(row.id)
      const po = poPending.get(key)
      const covered = toQty(row.pendingQty) > 0 && po && toQty(po.pending) >= toQty(shortageTotals.get(key))
      const status = covered ? 'po_created' : 'open'
      const updates = {}
      if (row.status !== status) updates.status = status
      if (covered) {
        const poId = linkPo?.id || po.poId
        const poNumber = linkPo?.poNumber || po.poNumber
        if (poId && String(row.poId || '') !== String(poId)) updates.poId = poId
        if (poNumber && row.poNumber !== poNumber) updates.poNumber = poNumber
      }
      if (Object.keys(updates).length) await row.update(updates)
    }
  }

  async _close(row, extraNote = '', notify = true) {
    if (row.status === 'closed') {
      if (Number(row.pendingQty) !== 0) await row.update({ pendingQty: 0 })
      return
    }
    const stock = notify ? await this._stockFor(row.partNumber, row.unit) : null
    await row.update({ status: 'closed', pendingQty: 0 })
    if (!notify) return
    notifyProcurement(
      'stock_shortage_closed',
      `Shortage closed: ${row.partNumber}`,
      `Stock updated — ${qty(stock)} ${row.unit || ''} available${row.mrNumber ? ` (MR ${row.mrNumber})` : ''}${extraNote ? `. ${extraNote}` : ''}`.trim(),
      { shortageId: row.id, partNumber: row.partNumber, mrNumber: row.mrNumber }
    )
  }

  _notifyOpened(row, partNumber, required, stock, pending, titlePrefix = 'Shortage') {
    const unitLabel = row.unit ? ` ${row.unit}` : ''
    const body = `Work order ${row.workOrderBatchNumber || '-'}: required ${qty(required)}${unitLabel}, available ${qty(stock)}${unitLabel}, pending ${qty(pending)}${unitLabel}`
    notifyProcurement(
      'stock_shortage_opened',
      `${titlePrefix}: ${partNumber} — ${qty(pending)} to procure`,
      body,
      { shortageId: row.id, partNumber }
    )
    notifyInApp({
      eventKey: 'stock_shortage_opened',
      title: `${titlePrefix} raised for ${partNumber}`,
      body,
      link: SHORTAGE_LINK,
      data: { shortageId: row.id, partNumber },
      target: { role: FLOOR_ROLE },
    })
  }

  async _applyAggregate({ workOrderId, partNumber, requirements, rows = [], notify = true }) {
    if (!workOrderId || !partNumber) return
    const canonicalPart = requirements[0]?.componentPartNo || rows[0]?.partNumber || partNumber
    const required = requirements.reduce((sum, req) => sum + requiredQty(req), 0)
    const partUnits = await this._partUnitMap([canonicalPart])
    const canonicalUnit = requirements.find((req) => req.unit)?.unit || rows.find((row) => row.unit)?.unit || partUnits.get(String(canonicalPart).toLowerCase()) || null
    const stock = await this._stockFor(canonicalPart, canonicalUnit)
    const pending = Math.max(0, required - stock)
    const activeRows = rows.filter((row) => row.status !== 'closed')
    const primary = activeRows[0] || rows[0] || null

    if (!requirements.length || required <= 0 || pending <= 0) {
      for (const row of rows) {
        await this._close(row, requirements.length ? 'Work order requirement covered by stock' : 'Work order requirement no longer exists', notify)
      }
      return
    }

    const source = requirements[0]
    const display = shortageDisplay(requirements)
    if (!primary) {
      const created = await StockShortage.create({
        requirementId: null,
        mrNumber: null,
        workOrderId,
        workOrderBatchNumber: source.workOrderBatchNumber || null,
        partNumber: canonicalPart,
        partName: source.componentPartName || null,
        unit: canonicalUnit,
        ...display,
        requiredQty: required,
        pendingQty: pending,
        status: 'open',
      })
      if (notify) this._notifyOpened(created, canonicalPart, required, stock, pending)
      return
    }

    const linked = rows.find((row) => row.poId || row.inwardId || Number(row.acceptedQty) > 0 || Number(row.rejectedQty) > 0) || null
    const wasClosed = primary.status === 'closed'
    const updates = {
      requirementId: null,
      mrNumber: null,
      workOrderId,
      workOrderBatchNumber: source.workOrderBatchNumber || primary.workOrderBatchNumber || null,
      partNumber: canonicalPart,
      partName: source.componentPartName || primary.partName || null,
      unit: canonicalUnit || primary.unit || null,
      ...display,
      requiredQty: required,
      pendingQty: pending,
      status: wasClosed ? 'open' : primary.status,
    }

    if (wasClosed) {
      Object.assign(updates, {
        poId: linked?.poId || null,
        poNumber: linked?.poNumber || null,
        inwardId: linked?.inwardId || null,
        acceptedQty: linked?.acceptedQty || 0,
        rejectedQty: linked?.rejectedQty || 0,
        lastInspectedAt: linked?.lastInspectedAt || null,
      })
    } else if (linked) {
      if (!primary.poId && linked.poId) {
        updates.poId = linked.poId
        updates.poNumber = linked.poNumber
      }
      if (!primary.inwardId && linked.inwardId) updates.inwardId = linked.inwardId
      if (!Number(primary.acceptedQty) && linked.acceptedQty) updates.acceptedQty = linked.acceptedQty
      if (!Number(primary.rejectedQty) && linked.rejectedQty) updates.rejectedQty = linked.rejectedQty
      if (!primary.lastInspectedAt && linked.lastInspectedAt) updates.lastInspectedAt = linked.lastInspectedAt
    }

    await primary.update(updates)
    for (const row of rows) {
      if (row.id !== primary.id) await row.destroy()
    }
    if (wasClosed && notify) this._notifyOpened(primary, canonicalPart, required, stock, pending, 'Shortage reopened')
  }

  async evaluateWorkOrderPart(workOrderId, partNumber, { notify = true } = {}) {
    if (!workOrderId || !partNumber) return
    const key = pairKey(workOrderId, partNumber)
    const [requirements, shortages] = await Promise.all([
      MaterialRequirement.findAll({
        where: { workOrderId, status: { [Op.notIn]: TERMINAL_REQ_STATUSES } },
        order: [['createdAt', 'ASC']],
      }),
      StockShortage.findAll({
        where: { workOrderId },
        order: [['createdAt', 'ASC']],
      }),
    ])
    await this._applyAggregate({
      workOrderId,
      partNumber,
      requirements: requirements.filter((req) => pairKey(workOrderId, req.componentPartNo) === key),
      rows: shortages.filter((row) => pairKey(workOrderId, row.partNumber) === key),
      notify,
    })
  }

  async reconcileWorkOrderShortages({ notify = false } = {}) {
    const [requirements, shortages] = await Promise.all([
      MaterialRequirement.findAll({
        where: { workOrderId: { [Op.ne]: null }, status: { [Op.notIn]: TERMINAL_REQ_STATUSES } },
        order: [['createdAt', 'ASC']],
      }),
      StockShortage.findAll({
        where: { workOrderId: { [Op.ne]: null } },
        order: [['createdAt', 'ASC']],
      }),
    ])

    const groups = new Map()
    const groupFor = (workOrderId, partNumber) => {
      const key = pairKey(workOrderId, partNumber)
      if (!groups.has(key)) groups.set(key, { workOrderId, partNumber, requirements: [], rows: [] })
      return groups.get(key)
    }

    for (const req of requirements) {
      if (!req.componentPartNo) continue
      groupFor(req.workOrderId, req.componentPartNo).requirements.push(req)
    }
    for (const row of shortages) {
      if (!row.partNumber) continue
      groupFor(row.workOrderId, row.partNumber).rows.push(row)
    }

    for (const group of groups.values()) {
      await this._applyAggregate({ ...group, notify })
    }
  }

  async evaluateRequirements(input) {
    const rows = (Array.isArray(input) ? input : [input]).filter(Boolean)
    const workOrderParts = new Map()
    const legacy = []

    for (const req of rows) {
      if (!req.componentPartNo) continue
      if (req.workOrderId) {
        workOrderParts.set(pairKey(req.workOrderId, req.componentPartNo), {
          workOrderId: req.workOrderId,
          partNumber: req.componentPartNo,
        })
      } else {
        legacy.push(req)
      }
    }

    for (const pair of workOrderParts.values()) {
      await this.evaluateWorkOrderPart(pair.workOrderId, pair.partNumber)
    }
    for (const req of legacy) await this._evaluateLegacyRequirement(req)
  }

  async _evaluateLegacyRequirement(req) {
    const required = requiredQty(req)
    if (required <= 0) return
    const stock = await this._stockFor(req.componentPartNo, req.unit)
    const existing = await StockShortage.findOne({ where: { requirementId: req.id } })

    if (stock >= required) {
      if (existing && existing.status !== 'closed') await this._close(existing, 'Requirement covered by stock')
      return
    }

    const pending = required - stock
    const display = shortageDisplay([req])
    if (existing) {
      const reopen = existing.status === 'closed'
      await existing.update({
        requiredQty: required,
        pendingQty: pending,
        partName: req.componentPartName || existing.partName,
        unit: req.unit || existing.unit || null,
        mrNumber: req.mrNumber || existing.mrNumber,
        workOrderId: req.workOrderId || existing.workOrderId,
        workOrderBatchNumber: req.workOrderBatchNumber || existing.workOrderBatchNumber,
        ...display,
        ...(reopen ? { status: 'open', poId: null, poNumber: null, inwardId: null, acceptedQty: 0, rejectedQty: 0 } : {}),
      })
      if (reopen) this._notifyOpened(existing, req.componentPartNo, required, stock, pending, 'Shortage reopened')
      return
    }

    const created = await StockShortage.create({
      requirementId: req.id,
      mrNumber: req.mrNumber || null,
      workOrderId: req.workOrderId || null,
      workOrderBatchNumber: req.workOrderBatchNumber || null,
      partNumber: req.componentPartNo,
      partName: req.componentPartName || null,
      unit: req.unit || null,
      ...display,
      requiredQty: required,
      pendingQty: pending,
      status: 'open',
    })
    this._notifyOpened(created, req.componentPartNo, required, stock, pending)
  }

  async closeForRequirement(requirementId) {
    const row = await StockShortage.findOne({ where: { requirementId, status: { [Op.ne]: 'closed' } } })
    if (row) await this._close(row, 'Requirement deleted')
  }

  async deleteForRequirement(requirementId) {
    await StockShortage.destroy({ where: { requirementId } })
  }

  /* ─── Purchase order created ─── */

  async onPoCreated(po) {
    const parts = (po.lines || []).map((l) => l.partNumber).filter(Boolean)
    if (!parts.length) return
    const partSet = new Set(parts.map((p) => String(p).toLowerCase()))
    const active = await StockShortage.findAll({ where: { status: { [Op.in]: ['open', 'po_created'] } } })
    const matching = active.filter((row) => partSet.has(String(row.partNumber).toLowerCase()))
    if (!matching.length) return
    const openIds = new Set(matching.filter((row) => row.status === 'open').map((row) => row.id))
    await this._refreshPoStatuses(matching, { linkPo: po })
    for (const row of matching) {
      if (!openIds.has(row.id) || row.status !== 'po_created') continue
      notifyProcurement(
        'stock_shortage_po_created',
        `PO ${po.poNumber} created for ${row.partNumber}`,
        `Shortage for MR ${row.mrNumber || '-'} now covered by purchase order ${row.poNumber || po.poNumber} (${qty(row.pendingQty)} pending)`,
        { shortageId: row.id, partNumber: row.partNumber, poNumber: row.poNumber || po.poNumber, poId: row.poId || po.id }
      )
    }
  }

  /* ─── Material inward created ─── */

  async onInwardCreated(inward) {
    const candidates = await StockShortage.findAll({ where: { status: 'po_created' } })
    for (const row of candidates) {
      const byId = inward.purchaseOrderId && row.poId && String(row.poId) === String(inward.purchaseOrderId)
      const byNumber = inward.orderNumber && row.poNumber &&
        String(row.poNumber).toLowerCase() === String(inward.orderNumber).toLowerCase()
      if (!byId && !byNumber) continue
      await row.update({ inwardId: inward.id, status: 'inward_created' })
      notifyProcurement(
        'stock_shortage_inward_created',
        `Material inward received for ${row.partNumber}`,
        `PO ${row.poNumber || inward.orderNumber || '-'} received — incoming inspection pending`,
        { shortageId: row.id, partNumber: row.partNumber, inwardId: inward.id, poNumber: row.poNumber }
      )
    }
  }

  /* ─── Incoming inspection completed (stock updated) ─── */

  async onInspectionDone(inward, affectedLines) {
    const unitByPart = new Map()
    for (const line of affectedLines || []) {
      if (line.partNumber && line.unit) unitByPart.set(line.partNumber, line.unit)
    }
    const parts = [...new Set((affectedLines || []).map((l) => l.partNumber).filter(Boolean))]
    for (const part of parts) {
      const unit = unitByPart.get(part) || null
      const mine = (affectedLines || []).filter((l) => l.partNumber === part && (!unit || !l.unit || l.unit === unit))
      const accepted = mine.reduce((s, l) => s + (Number(l.quantityAccepted) || 0), 0)
      const rejected = mine.reduce((s, l) => s + (Number(l.quantityRejected) || 0), 0)
      const stock = await this._stockFor(part, unit)
      const rows = await StockShortage.findAll({
        where: { partNumber: part, status: { [Op.ne]: 'closed' } },
        order: [['createdAt', 'ASC']],
      })
      let pool = stock
      for (const row of rows) {
        const linked = (inward.id && row.inwardId && String(row.inwardId) === String(inward.id)) ||
          (inward.purchaseOrderId && row.poId && String(row.poId) === String(inward.purchaseOrderId))
        if (linked) {
          await row.update({ acceptedQty: accepted, rejectedQty: rejected, lastInspectedAt: new Date() })
        }
        const required = Number(row.requiredQty) || 0
        const avail = Math.min(pool, required)
        const pending = required - avail
        pool -= avail
        if (pending <= 0) {
          await this._close(row, rejected > 0 ? `Inspection: ${qty(accepted)} accepted, ${qty(rejected)} rejected` : '')
          continue
        }
        const updates = { pendingQty: pending }
        if (linked) {
          updates.status = 'open'
          updates.poId = null
          updates.poNumber = null
          updates.inwardId = null
        }
        await row.update(updates)
        if (linked) {
          notifyProcurement(
            'stock_shortage_inspection',
            rejected > 0
              ? `Inspection done: ${qty(rejected)}${unit ? ` ${unit}` : ''} rejected for ${part} — ${qty(pending)}${unit ? ` ${unit}` : ''} still pending`
              : `Inspection done for ${part} — ${qty(pending)}${unit ? ` ${unit}` : ''} still pending`,
            `Accepted ${qty(accepted)}${unit ? ` ${unit}` : ''}, rejected ${qty(rejected)}${unit ? ` ${unit}` : ''}. Stock ${qty(stock)}${unit ? ` ${unit}` : ''}. Raise a new PO for the pending quantity.`,
            { shortageId: row.id, partNumber: row.partNumber, accepted, rejected, pending }
          )
        }
      }
    }
  }

  /* ─── Stock-register reorder shortages ─── */

  async _reorderShortages(excludeParts = new Set()) {
    const rows = await StockRegister.findAll({
      attributes: ['id', 'partNumber', 'description', 'unit', 'currentStock', 'reorderLevel'],
      where: { reorderLevel: { [Op.ne]: null } },
      paranoid: true,
    })

    const byPart = new Map()
    for (const row of rows) {
      const partNumber = String(row.partNumber || '').trim()
      if (!partNumber) continue
      if (excludeParts.has(partNumber.toLowerCase())) continue
      const key = `${partNumber.toLowerCase()}::${String(row.unit || '').toLowerCase()}`
      const item = byPart.get(key) || {
        id: row.id,
        partNumber,
        description: null,
        unit: row.unit || null,
        currentStock: 0,
        reorderLevel: 0,
      }
      item.description = item.description || row.description || null
      item.unit = item.unit || row.unit || null
      item.currentStock += Number(row.currentStock) || 0
      item.reorderLevel += Number(row.reorderLevel) || 0
      byPart.set(key, item)
    }

    const now = new Date().toISOString()
    return [...byPart.values()]
      .filter((item) => item.reorderLevel > item.currentStock)
      .map((item) => ({
        id: `stock-register:${item.id}`,
        source: 'stock_register',
        requirementId: null,
        mrNumber: null,
        workOrderId: null,
        workOrderBatchNumber: null,
        partNumber: item.partNumber,
        partName: item.description,
        unit: item.unit,
        productPartNo: null,
        productPartName: null,
        subAssemblyCode: null,
        subAssemblyName: null,
        subAssemblyBreakdown: null,
        requiredQty: Math.round(item.reorderLevel * 10000) / 10000,
        pendingQty: Math.round((item.reorderLevel - item.currentStock) * 10000) / 10000,
        status: 'open',
        poId: null,
        poNumber: null,
        inwardId: null,
        acceptedQty: 0,
        rejectedQty: 0,
        lastInspectedAt: null,
        availableStock: Math.round(item.currentStock * 10000) / 10000,
        createdAt: now,
        updatedAt: now,
      }))
  }

  async _enrichRows(rows) {
    if (!rows.length) return rows
    const parts = [...new Set(rows.map((row) => row.partNumber).filter(Boolean))]
    const history = await purchaseHistoryService.findLastPurchases(parts)
    const historyMap = new Map(history.map((row) => [String(row.partNumber).toLowerCase(), row]))
    return rows.map((row) => {
      const last = historyMap.get(String(row.partNumber).toLowerCase()) || null
      return {
        ...row,
        source: row.source || 'requirement',
        workOrderNumber: row.workOrderBatchNumber || null,
        lastPoNumber: last?.poNumber || null,
        lastPurchasePrice: last?.unitPrice ?? null,
        lastPurchaseUnit: last?.unit || null,
        lastPoDate: last?.poDate || null,
      }
    })
  }

  async _bomSubAssemblyMap() {
    const map = new Map()
    const [rows] = await sequelize.query(`
      SELECT product_part_no, sub_assembly_id, sub_assembly_qty
      FROM boms
      WHERE deleted_at IS NULL AND status = 'Active' AND sub_assembly_id IS NOT NULL
    `)
    for (const row of rows || []) {
      const productKey = productPartKey(row.product_part_no)
      if (!productKey || !row.sub_assembly_id) continue
      const qty = Number(row.sub_assembly_qty)
      map.set(`${productKey}::${String(row.sub_assembly_id)}`, Number.isFinite(qty) && qty > 0 ? qty : 1)
    }
    return map
  }

  /* ─── Grouped shortage view: WO + product accordions ─── */

  async listShortageGroups({ includeClosed = false } = {}) {
    await this.reconcileWorkOrderShortages({ notify: false })

    const requirements = await MaterialRequirement.findAll({
      where: { workOrderId: { [Op.ne]: null }, status: { [Op.notIn]: TERMINAL_REQ_STATUSES } },
      order: [['createdAt', 'ASC']],
    })
    if (!requirements.length) {
      return { groups: [], reorderRows: await this._enrichRows(await this._reorderShortages(new Set())) }
    }

    const workOrderIds = [...new Set(requirements.map((req) => req.workOrderId).filter(Boolean))]
    const shortageWhere = { workOrderId: { [Op.in]: workOrderIds } }
    if (!includeClosed) shortageWhere.status = { [Op.ne]: 'closed' }

    const [shortageRows, bomQtyMap] = await Promise.all([
      StockShortage.findAll({ where: shortageWhere, order: [['createdAt', 'ASC']] }),
      this._bomSubAssemblyMap(),
    ])
    await this._refreshPoStatuses(shortageRows)

    const shortageIndex = new Map()
    for (const row of shortageRows) {
      const groupKey = `${row.workOrderId || ''}::${productPartKey(row.productPartNo)}`
      const key = `${groupKey}::${String(row.partNumber || '').trim().toLowerCase()}`
      const existing = shortageIndex.get(key)
      if (!existing) {
        shortageIndex.set(key, { ...row.toJSON(), pendingQty: toQty(row.pendingQty), requiredQty: toQty(row.requiredQty) })
        continue
      }
      existing.pendingQty = toQty(existing.pendingQty + toQty(row.pendingQty))
      existing.requiredQty = toQty(existing.requiredQty + toQty(row.requiredQty))
      if (!existing.poNumber && row.poNumber) existing.poNumber = row.poNumber
      if (!existing.poId && row.poId) existing.poId = row.poId
    }

    const groups = new Map()
    for (const req of requirements) {
      const groupKey = `${req.workOrderId || ''}::${productPartKey(req.productPartNo)}`
      let group = groups.get(groupKey)
      if (!group) {
        group = {
          key: groupKey,
          workOrderId: req.workOrderId || null,
          workOrderBatchNumber: req.workOrderBatchNumber || null,
          productPartNo: req.productPartNo || null,
          productPartName: req.productPartName || null,
          workOrderQty: 0,
          batchQty: new Map(),
          mrNumbers: new Set(),
          subAssemblies: new Map(),
          directMaterials: new Map(),
          subAssemblyMaterials: new Map(),
        }
        groups.set(groupKey, group)
      }
      if (!group.workOrderBatchNumber && req.workOrderBatchNumber) group.workOrderBatchNumber = req.workOrderBatchNumber
      if (!group.productPartName && req.productPartName) group.productPartName = req.productPartName
      if (req.mrNumber) group.mrNumbers.add(req.mrNumber)

      const batchKey = req.batchNumber || req.workOrderBatchNumber || req.mrNumber || req.id
      const batchQty = toQty(req.quantityRequired) > 0
        ? toQty(toQty(req.quantityTotal) / toQty(req.quantityRequired))
        : 0
      if (!group.batchQty.has(batchKey)) group.batchQty.set(batchKey, batchQty)

      for (const entry of requirementBreakdown(req)) {
        const isDirect = !entry.subAssemblyId && (!entry.name || entry.name === 'Direct')
        const partNumber = String(req.componentPartNo || '').trim()
        if (!partNumber) continue
        const partKey = partNumber.toLowerCase()

        if (isDirect) {
          const row = group.directMaterials.get(partKey) || {
            partNumber,
            partName: req.componentPartName || null,
            unit: req.unit || null,
            qtyTotal: 0,
            mrNumbers: new Set(),
          }
          row.qtyTotal = toQty(row.qtyTotal + toQty(entry.qtyTotal))
          if (!row.partName && req.componentPartName) row.partName = req.componentPartName
          if (!row.unit && req.unit) row.unit = req.unit
          if (req.mrNumber) row.mrNumbers.add(req.mrNumber)
          group.directMaterials.set(partKey, row)
          continue
        }

        const subKey = entry.subAssemblyId
          ? `id:${entry.subAssemblyId}`
          : `name:${String(entry.code || '').toLowerCase()}|${String(entry.name || '').toLowerCase()}`
        const sub = group.subAssemblies.get(subKey) || {
          key: subKey,
          subAssemblyId: entry.subAssemblyId || null,
          code: entry.code || null,
          name: entry.name || null,
          qtyPerProduct: null,
          batchTotals: new Map(),
        }
        const bomQty = entry.subAssemblyQtyPerProduct != null
          ? toQty(entry.subAssemblyQtyPerProduct)
          : bomQtyMap.get(`${productPartKey(req.productPartNo)}::${entry.subAssemblyId}`)
        const qtyTotal = entry.subAssemblyQtyTotal != null
          ? toQty(entry.subAssemblyQtyTotal)
          : (bomQty != null && batchQty > 0 ? toQty(bomQty * batchQty) : 0)
        const batchTotal = sub.batchTotals.get(batchKey) || 0
        sub.batchTotals.set(batchKey, Math.max(batchTotal, qtyTotal))
        if (sub.qtyPerProduct == null && bomQty != null) sub.qtyPerProduct = toQty(bomQty)
        group.subAssemblies.set(subKey, sub)

        const row = group.subAssemblyMaterials.get(partKey) || {
          partNumber,
          partName: req.componentPartName || null,
          unit: req.unit || null,
          qtyTotal: 0,
          labels: new Set(),
          mrNumbers: new Set(),
        }
        row.qtyTotal = toQty(row.qtyTotal + toQty(entry.qtyTotal))
        if (!row.partName && req.componentPartName) row.partName = req.componentPartName
        if (!row.unit && req.unit) row.unit = req.unit
        if (req.mrNumber) row.mrNumbers.add(req.mrNumber)
        const label = [entry.code, entry.name].filter(Boolean).join(' - ')
        if (label) row.labels.add(label)
        group.subAssemblyMaterials.set(partKey, row)
      }
    }

    const output = []
    for (const group of groups.values()) {
      group.workOrderQty = toQty([...group.batchQty.values()].reduce((sum, value) => sum + (Number(value) || 0), 0))

      const subAssemblies = [...group.subAssemblies.values()]
        .map((sub) => {
          const qtyTotal = toQty([...sub.batchTotals.values()].reduce((sum, value) => sum + (Number(value) || 0), 0))
          const qtyPerProduct = sub.qtyPerProduct != null
            ? toQty(sub.qtyPerProduct)
            : (group.workOrderQty > 0 ? toQty(qtyTotal / group.workOrderQty) : 0)
          return {
            key: sub.key,
            subAssemblyId: sub.subAssemblyId,
            code: sub.code,
            name: sub.name,
            qtyPerProduct,
            qtyTotal,
            shortageQty: qtyTotal,
          }
        })
        .sort((a, b) => String(a.code || a.name || '').localeCompare(String(b.code || b.name || '')))

      const directMaterials = [...group.directMaterials.values()].map((row) => ({
        ...row,
        kind: 'direct',
      }))
      const subAssemblyMaterials = [...group.subAssemblyMaterials.values()].map((row) => ({
        ...row,
        kind: 'sub',
      }))

      const totalsByPart = new Map()
      for (const row of directMaterials) {
        const key = row.partNumber.toLowerCase()
        const totals = totalsByPart.get(key) || { direct: 0, sub: 0 }
        totals.direct = toQty(totals.direct + toQty(row.qtyTotal))
        totalsByPart.set(key, totals)
      }
      for (const row of subAssemblyMaterials) {
        const key = row.partNumber.toLowerCase()
        const totals = totalsByPart.get(key) || { direct: 0, sub: 0 }
        totals.sub = toQty(totals.sub + toQty(row.qtyTotal))
        totalsByPart.set(key, totals)
      }

      const buildMaterialRow = (row) => {
        const key = row.partNumber.toLowerCase()
        const totals = totalsByPart.get(key) || { direct: 0, sub: 0 }
        const shortage = shortageIndex.get(`${group.key}::${key}`) || null
        const allocations = allocateShortage(shortage?.pendingQty || 0, [totals.direct, totals.sub])
        const allocated = row.kind === 'direct' ? allocations[0] : allocations[1]
        const qtyTotal = toQty(row.qtyTotal)
        return {
          key: `${group.key}::${row.kind}::${key}`,
          partNumber: row.partNumber,
          partName: row.partName || null,
          unit: row.unit || null,
          qtyPerProduct: group.workOrderQty > 0 ? toQty(qtyTotal / group.workOrderQty) : 0,
          qtyTotal,
          shortageQty: toQty(allocated),
          availableQty: toQty(Math.max(0, qtyTotal - allocated)),
          status: shortage?.status || 'covered',
          poId: shortage?.poId || null,
          poNumber: shortage?.poNumber || null,
          inwardId: shortage?.inwardId || null,
          acceptedQty: toQty(shortage?.acceptedQty || 0),
          rejectedQty: toQty(shortage?.rejectedQty || 0),
          lastInspectedAt: shortage?.lastInspectedAt || null,
          mrNumbers: [...(row.mrNumbers || [])],
          subAssemblyLabels: row.kind === 'sub' ? [...(row.labels || [])] : [],
        }
      }

      const direct = directMaterials.map(buildMaterialRow).sort((a, b) => a.partNumber.localeCompare(b.partNumber))
      const sub = subAssemblyMaterials.map(buildMaterialRow).sort((a, b) => a.partNumber.localeCompare(b.partNumber))
      const allMaterialRows = [...direct, ...sub]

      const hasSub = subAssemblies.length > 0
      const hasRmShortage = allMaterialRows.some((row) => toQty(row.shortageQty) > 0)
      if (!hasSub && !hasRmShortage) continue

      const statuses = allMaterialRows.map((row) => row.status).filter((status) => status !== 'covered')
      const status = statuses.includes('open')
        ? 'open'
        : statuses.includes('po_created')
          ? 'po_created'
          : statuses.includes('inward_created')
            ? 'inward_created'
            : 'covered'

      output.push({
        key: group.key,
        workOrderId: group.workOrderId,
        workOrderBatchNumber: group.workOrderBatchNumber,
        productPartNo: group.productPartNo,
        productPartName: group.productPartName,
        workOrderQty: group.workOrderQty,
        mrNumbers: [...group.mrNumbers],
        subAssemblies,
        directMaterials: direct,
        subAssemblyMaterials: sub,
        status,
        rmShortageTotal: toQty(allMaterialRows.reduce((sum, row) => sum + toQty(row.shortageQty), 0)),
        subAssemblyRequiredTotal: toQty(subAssemblies.reduce((sum, row) => sum + toQty(row.qtyTotal), 0)),
      })
    }

    const flatMaterialRows = output.flatMap((group) => [...group.directMaterials, ...group.subAssemblyMaterials])
    const enriched = await this._enrichRows(flatMaterialRows)
    const enrichmentByPart = new Map()
    for (const row of enriched) {
      const key = String(row.partNumber || '').toLowerCase()
      if (!enrichmentByPart.has(key)) {
        enrichmentByPart.set(key, {
          lastPoNumber: row.lastPoNumber || null,
          lastPurchasePrice: row.lastPurchasePrice ?? null,
          lastPurchaseUnit: row.lastPurchaseUnit || null,
          lastPoDate: row.lastPoDate || null,
        })
      }
    }
    for (const group of output) {
      const applyEnrichment = (row) => {
        const extra = enrichmentByPart.get(String(row.partNumber || '').toLowerCase())
        return extra ? { ...row, ...extra } : row
      }
      group.directMaterials = group.directMaterials.map(applyEnrichment)
      group.subAssemblyMaterials = group.subAssemblyMaterials.map(applyEnrichment)
    }

    output.sort((a, b) => String(a.productPartNo || '').localeCompare(String(b.productPartNo || '')) || String(a.workOrderBatchNumber || '').localeCompare(String(b.workOrderBatchNumber || '')))

    const activeParts = new Set(flatMaterialRows.map((row) => String(row.partNumber || '').toLowerCase()))
    const reorderRows = await this._enrichRows(await this._reorderShortages(activeParts))
    return { groups: output, reorderRows }
  }

  /* ─── List with live stock recompute ─── */

  async listShortages({ includeClosed = false } = {}) {
    await this.reconcileWorkOrderShortages({ notify: false })
    const where = includeClosed ? {} : { status: { [Op.ne]: 'closed' } }
    const rows = await StockShortage.findAll({ where, order: [['createdAt', 'ASC']] })

    const parts = rows.map((r) => r.partNumber)
    const [stockMap, partUnits] = await Promise.all([this._stockMap(parts), this._partUnitMap(parts)])

    const reqIds = [...new Set(rows.filter((r) => r.requirementId).map((r) => r.requirementId))]
    const reqStatus = new Map()
    if (reqIds.length) {
      const reqs = await MaterialRequirement.findAll({
        where: { id: { [Op.in]: reqIds } },
        paranoid: false,
        attributes: ['id', 'status', 'deletedAt'],
      })
      for (const r of reqs) {
        reqStatus.set(String(r.id), r.deletedAt ? '__deleted__' : r.status)
      }
    }

    const pools = new Map()

    for (const row of rows) {
      const key = String(row.partNumber).toLowerCase()
      const unit = String(row.unit || partUnits.get(key) || '').toLowerCase()
      const poolKey = `${key}::${unit}`
      const stockForUnit = stockMap.get(key)?.get(unit) || 0
      if (!pools.has(poolKey)) pools.set(poolKey, stockForUnit)
      let pool = pools.get(poolKey)

      if (row.requirementId) {
        const st = reqStatus.get(String(row.requirementId))
        if (st === undefined || st === '__deleted__' || TERMINAL_REQ_STATUSES.includes(st)) {
          if (row.status !== 'closed') {
            await row.update({ status: 'closed', pendingQty: 0 })
            notifyProcurement(
              'stock_shortage_closed',
              `Shortage closed: ${row.partNumber}`,
              st === undefined || st === '__deleted__'
                ? 'Source material requirement no longer exists'
                : `Requirement status is ${st}`,
              { shortageId: row.id, partNumber: row.partNumber, mrNumber: row.mrNumber }
            )
          }
          continue
        }
      }

      if (row.status !== 'closed') {
        const required = Number(row.requiredQty) || 0
        const avail = Math.min(pool, required)
        const pending = required - avail
        pool -= avail
        pools.set(poolKey, pool)

        if (pending <= 0) {
          await this._close(row)
        } else if (Number(row.pendingQty) !== pending) {
          await row.update({ pendingQty: pending })
        }
      }
    }

    await this._refreshPoStatuses(rows.filter((row) => row.status !== 'closed'))

    const output = []
    for (const row of rows) {
      if (!includeClosed && row.status === 'closed') continue
      const key = String(row.partNumber).toLowerCase()
      const unit = String(row.unit || partUnits.get(key) || '').toLowerCase()
      const stockForUnit = stockMap.get(key)?.get(unit) || 0
      output.push({ ...row.toJSON(), source: 'requirement', availableStock: stockForUnit })
    }

    const activeParts = new Set(
      output.filter((row) => row.status !== 'closed').map((row) => String(row.partNumber).toLowerCase())
    )
    const reorderRows = await this._reorderShortages(activeParts)
    return this._enrichRows([...output, ...reorderRows])
  }
}

const shortageService = new ShortageService()

module.exports = { shortageService, ShortageService }
