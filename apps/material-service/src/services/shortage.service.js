'use strict'

const { Op } = require('sequelize')
const { notifyInApp } = require('@aerospace/shared-utils')
const { StockShortage, StockRegister, MaterialRequirement } = require('../models')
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

class ShortageService {
  async _stockMap(parts) {
    const unique = [...new Set(parts.map((p) => String(p || '').trim()).filter(Boolean))]
    const map = new Map()
    if (!unique.length) return map
    const rows = await StockRegister.findAll({
      attributes: ['partNumber', 'currentStock'],
      where: { partNumber: { [Op.in]: unique } },
      paranoid: true,
    })
    for (const r of rows) {
      const key = String(r.partNumber).toLowerCase()
      map.set(key, (map.get(key) || 0) + (Number(r.currentStock) || 0))
    }
    return map
  }

  async _stockFor(part) {
    const map = await this._stockMap([part])
    return map.get(String(part).toLowerCase()) || 0
  }

  async _close(row, extraNote = '', notify = true) {
    if (row.status === 'closed') {
      if (Number(row.pendingQty) !== 0) await row.update({ pendingQty: 0 })
      return
    }
    const stock = notify ? await this._stockFor(row.partNumber) : null
    await row.update({ status: 'closed', pendingQty: 0 })
    if (!notify) return
    notifyProcurement(
      'stock_shortage_closed',
      `Shortage closed: ${row.partNumber}`,
      `Stock updated — ${qty(stock)} available${row.mrNumber ? ` (MR ${row.mrNumber})` : ''}${extraNote ? `. ${extraNote}` : ''}`,
      { shortageId: row.id, partNumber: row.partNumber, mrNumber: row.mrNumber }
    )
  }

  _notifyOpened(row, partNumber, required, stock, pending, titlePrefix = 'Shortage') {
    const body = `Work order ${row.workOrderBatchNumber || '-'}: required ${qty(required)}, available ${qty(stock)}, pending ${qty(pending)}`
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
    const stock = await this._stockFor(canonicalPart)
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
    if (!primary) {
      const created = await StockShortage.create({
        requirementId: null,
        mrNumber: null,
        workOrderId,
        workOrderBatchNumber: source.workOrderBatchNumber || null,
        partNumber: canonicalPart,
        partName: source.componentPartName || null,
        unit: source.unit || null,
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
      unit: source.unit || primary.unit || null,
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
    const stock = await this._stockFor(req.componentPartNo)
    const existing = await StockShortage.findOne({ where: { requirementId: req.id } })

    if (stock >= required) {
      if (existing && existing.status !== 'closed') await this._close(existing, 'Requirement covered by stock')
      return
    }

    const pending = required - stock
    if (existing) {
      const reopen = existing.status === 'closed'
      await existing.update({
        requiredQty: required,
        pendingQty: pending,
        partName: req.componentPartName || existing.partName,
        unit: req.unit || existing.unit,
        mrNumber: req.mrNumber || existing.mrNumber,
        workOrderId: req.workOrderId || existing.workOrderId,
        workOrderBatchNumber: req.workOrderBatchNumber || existing.workOrderBatchNumber,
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
    const open = await StockShortage.findAll({ where: { status: 'open' } })
    for (const row of open) {
      if (!partSet.has(String(row.partNumber).toLowerCase())) continue
      await row.update({ poId: po.id, poNumber: po.poNumber, status: 'po_created' })
      notifyProcurement(
        'stock_shortage_po_created',
        `PO ${po.poNumber} created for ${row.partNumber}`,
        `Shortage for MR ${row.mrNumber || '-'} now covered by purchase order ${po.poNumber} (${qty(row.pendingQty)} pending)`,
        { shortageId: row.id, partNumber: row.partNumber, poNumber: po.poNumber, poId: po.id }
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
    const parts = [...new Set((affectedLines || []).map((l) => l.partNumber).filter(Boolean))]
    for (const part of parts) {
      const mine = (affectedLines || []).filter((l) => l.partNumber === part)
      const accepted = mine.reduce((s, l) => s + (Number(l.quantityAccepted) || 0), 0)
      const rejected = mine.reduce((s, l) => s + (Number(l.quantityRejected) || 0), 0)
      const stock = await this._stockFor(part)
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
              ? `Inspection done: ${qty(rejected)} rejected for ${part} — ${qty(pending)} still pending`
              : `Inspection done for ${part} — ${qty(pending)} still pending`,
            `Accepted ${qty(accepted)}, rejected ${qty(rejected)}. Stock ${qty(stock)}. Raise a new PO for the pending quantity.`,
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
      const key = partNumber.toLowerCase()
      if (excludeParts.has(key)) continue
      const item = byPart.get(key) || {
        id: row.id,
        partNumber,
        description: null,
        unit: null,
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

  /* ─── List with live stock recompute ─── */

  async listShortages({ includeClosed = false } = {}) {
    await this.reconcileWorkOrderShortages({ notify: false })
    const where = includeClosed ? {} : { status: { [Op.ne]: 'closed' } }
    const rows = await StockShortage.findAll({ where, order: [['createdAt', 'ASC']] })

    const parts = rows.map((r) => r.partNumber)
    const stockMap = await this._stockMap(parts)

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
    const output = []

    for (const row of rows) {
      const key = String(row.partNumber).toLowerCase()
      if (!pools.has(key)) pools.set(key, stockMap.get(key) || 0)
      let pool = pools.get(key)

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
          if (includeClosed) output.push({ ...row.toJSON(), source: 'requirement', availableStock: stockMap.get(key) || 0 })
          continue
        }
      }

      if (row.status !== 'closed') {
        const required = Number(row.requiredQty) || 0
        const avail = Math.min(pool, required)
        const pending = required - avail
        pool -= avail
        pools.set(key, pool)

        if (pending <= 0) {
          await this._close(row)
        } else if (Number(row.pendingQty) !== pending) {
          await row.update({ pendingQty: pending })
        }
      }

      if (includeClosed || row.status !== 'closed') {
        output.push({ ...row.toJSON(), source: 'requirement', availableStock: stockMap.get(key) || 0 })
      }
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
