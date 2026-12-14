const { Op } = require('sequelize')
const { sequelize, RouteCard, RouteCardLine, MachineSchedule, LogEntry, FixtureDetail, Batch, Tool } = require('../models')
const { AppError, NotFoundError, getPlantCode, getPlantSqlFilter, emitEvent, cacheInvalidatePattern } = require('@aerospace/shared-utils')

class ProductionService {

  _productCode(partNumberName) {
    const raw = String(partNumberName || '').trim()
    if (!raw) return ''
    if (raw.includes(' - ')) return raw.substring(0, raw.indexOf(' - ')).trim()
    if (raw.includes(' / ')) return raw.substring(0, raw.indexOf(' / ')).trim()
    return raw
  }

  async _canonicalProductUnit(productId, partNumberName, requested, fallback = 'pcs') {
    const code = this._productCode(partNumberName)
    const unit = String(requested || '').trim()
    if (!productId && !code) return unit || fallback
    const [rows] = await sequelize.query(
      `SELECT product_no, unit FROM products
       WHERE deleted_at IS NULL
         AND (id::text = :productId OR product_no = :code OR internal_pn = :code)
       ORDER BY (product_no = :code) DESC, created_at DESC
       LIMIT 1`,
      { replacements: { productId: String(productId || ''), code: code || '' } }
    )
    const product = rows?.[0]
    const canonical = product?.unit || null
    if (canonical && unit && unit !== canonical) {
      throw new AppError(400, `Unit ${unit} does not match the product unit ${canonical} for ${product?.product_no || code || productId}`)
    }
    return canonical || unit || fallback
  }

  /* ─────────── ROUTE CARD ─────────── */

  async findAllRouteCards(query) {
    const { search, status, page = 1, limit = 50 } = query
    const where = {}
    if (search) {
      where[Op.or] = [
        { routeCardNo: { [Op.iLike]: `%${search}%` } },
        { workOrderBatchNumber: { [Op.iLike]: `%${search}%` } },
        { partNumberName: { [Op.iLike]: `%${search}%` } },
      ]
    }
    if (status) where.status = status
    const offset = (page - 1) * limit
    const { rows, count } = await RouteCard.findAndCountAll({ where, offset, limit: parseInt(limit), order: [['createdAt', 'DESC']] })
    const cardIds = rows.map((r) => r.id)
    const lines = cardIds.length
      ? await RouteCardLine.findAll({ where: { routeCardId: { [Op.in]: cardIds } }, order: [['sequenceNo', 'ASC']] })
      : []
    const byCard = lines.reduce((acc, l) => {
      ;(acc[l.routeCardId] = acc[l.routeCardId] || []).push(l)
      return acc
    }, {})
    const data = rows.map((r) => {
      const item = r.toJSON()
      item.lines = byCard[r.id] || []
      return item
    })
    return { data, total: count, page: parseInt(page), limit: parseInt(limit) }
  }

  async createRouteCard(data) {
    const header = data.header || data
    const lines = data.lines || []
    this.assertSingleFinalLine(lines)
    if (header.batchId) {
      const dup = await RouteCard.findOne({ where: { batchId: header.batchId } })
      if (dup) throw new AppError(409, `This batch already has route card "${dup.routeCardNo || dup.id}". Each batch can only have one route card.`)
    }
    const cardContext = {
      routeCardNo: header.routeCardNo || null,
      batchId: header.batchId || null,
      workOrderBatchNumber: header.workOrderBatchNumber || null,
    }
    await this.assertCompletionGate(cardContext, lines, header.status, { validateCompletedLines: true })
    const batch = header.batchId ? await Batch.findByPk(header.batchId) : null
    header.unit = await this._canonicalProductUnit(
      header.productId || batch?.productId,
      header.partNumberName || (batch ? `${batch.productNo || ''} - ${batch.productName || ''}` : ''),
      header.unit || batch?.unit
    )
    const card = await RouteCard.create(header)
    if (lines.length > 0) {
      await RouteCardLine.bulkCreate(lines.map((l) => ({ ...l, routeCardId: card.id })))
    }
    const result = await this.findRouteCardById(card.id)
    emitEvent('route_card.created', { routeCardId: card.id, routeCardNumber: card.routeCardNumber, productName: card.productName })
    return result
  }

  async findRouteCardById(id) {
    const card = await RouteCard.findByPk(id)
    if (!card) throw new NotFoundError('Route Card')
    const item = card.toJSON()
    item.lines = await RouteCardLine.findAll({ where: { routeCardId: id }, order: [['sequenceNo', 'ASC']] })
    return item
  }

  async updateRouteCard(id, data) {
    const card = await this.findRouteCardById(id)
    const header = data.header || data
    const { lines, ...headerData } = header
    const existing = (card.lines || []).map((l) => (l && typeof l.toJSON === 'function' ? l.toJSON() : l))
    const existingById = new Map(existing.map((l) => [l.id, l]))
    if (headerData.productId !== undefined || headerData.partNumberName !== undefined || headerData.batchId !== undefined || headerData.unit !== undefined) {
      const batch = (headerData.batchId ?? card.batchId) ? await Batch.findByPk(headerData.batchId ?? card.batchId) : null
      const contextChanged = headerData.productId !== undefined || headerData.partNumberName !== undefined || headerData.batchId !== undefined
      headerData.unit = await this._canonicalProductUnit(
        headerData.productId ?? card.productId ?? batch?.productId,
        headerData.partNumberName ?? card.partNumberName ?? (batch ? `${batch.productNo || ''} - ${batch.productName || ''}` : ''),
        headerData.unit !== undefined ? headerData.unit : contextChanged ? batch?.unit : (card.unit ?? batch?.unit)
      )
    }
    const incomingLines = data.lines || null
    const effectiveLines = incomingLines
      ? incomingLines.map((l, idx) => {
          const prev = l.id ? existingById.get(l.id) : null
          const merged = prev ? { ...prev, ...l } : { sequenceNo: idx + 1, ...l }
          if (prev) merged._prevStatus = prev.status || 'Pending'
          return merged
        })
      : existing
    this.assertSingleFinalLine(effectiveLines)
    if (headerData.batchId && headerData.batchId !== card.batchId) {
      const dup = await RouteCard.findOne({ where: { batchId: headerData.batchId } })
      if (dup) throw new AppError(409, `This batch already has route card "${dup.routeCardNo || dup.id}". Each batch can only have one route card.`)
    }
    await this.assertCompletionGate(card, effectiveLines, headerData.status, { validateCompletedLines: !!incomingLines, transitioningOnly: true })
    await RouteCard.update(headerData, { where: { id } })
    if (incomingLines) {
      const existingIds = new Set(existing.map((l) => l.id))
      const keepIds = []
      for (const l of incomingLines) {
        const { id: lineId, ...rest } = l
        if (lineId && existingIds.has(lineId)) {
          keepIds.push(lineId)
          await RouteCardLine.update(rest, { where: { id: lineId, routeCardId: id } })
        } else {
          const created = await RouteCardLine.create({ ...rest, routeCardId: id })
          keepIds.push(created.id)
        }
      }
      await RouteCardLine.destroy({ where: { routeCardId: id, id: { [Op.notIn]: keepIds } } })
    }
    return this.findRouteCardById(id)
  }

  async deleteRouteCard(id) {
    await this.findRouteCardById(id)
    await RouteCardLine.destroy({ where: { routeCardId: id } })
    await RouteCard.destroy({ where: { id } })
    return { id }
  }

  /* ─────────── ROUTE CARD LINE ─────────── */

  async findAllRouteCardLines(query) {
    const { search, routeCardId, page = 1, limit = 50 } = query
    const where = {}
    if (search) {
      where[Op.or] = [
        { operationDetail: { [Op.iLike]: `%${search}%` } },
        { machineAssigned: { [Op.iLike]: `%${search}%` } },
      ]
    }
    if (routeCardId) where.routeCardId = routeCardId
    const offset = (page - 1) * limit
    const { rows, count } = await RouteCardLine.findAndCountAll({ where, offset, limit: parseInt(limit), order: [['sequenceNo', 'ASC']] })
    return { data: rows, total: count, page: parseInt(page), limit: parseInt(limit) }
  }

  async createRouteCardLine(data) {
    if (data.isFinalInspection && data.routeCardId) {
      const existingFinal = await RouteCardLine.findOne({ where: { routeCardId: data.routeCardId, isFinalInspection: true } })
      if (existingFinal) throw new AppError(400, 'Only one final inspection process is allowed per route card.')
    }
    return RouteCardLine.create(data)
  }

  async findRouteCardLineById(id) {
    const line = await RouteCardLine.findByPk(id)
    if (!line) throw new NotFoundError('Route Card Line')
    return line
  }

  async updateRouteCardLine(id, data) {
    const line = await this.findRouteCardLineById(id)
    if (data.isFinalInspection) {
      const existingFinal = await RouteCardLine.findOne({ where: { routeCardId: line.routeCardId, id: { [Op.ne]: id }, isFinalInspection: true } })
      if (existingFinal) throw new AppError(400, 'Only one final inspection process is allowed per route card.')
    }
    const transitioningToCompleted = data.status === 'Completed' && line.status !== 'Completed'
    if (transitioningToCompleted) {
      const rc = await RouteCard.findByPk(line.routeCardId)
      const effective = { ...(line.toJSON ? line.toJSON() : line), ...data }
      let allLines = null
      if (effective.isFinalInspection) {
        const siblings = await RouteCardLine.findAll({ where: { routeCardId: line.routeCardId } })
        allLines = siblings.map((l) => {
          const json = l.toJSON ? l.toJSON() : l
          return l.id === id ? { ...json, ...data } : json
        })
      }
      await this.assertLineReady(rc, effective, `Operation "${effective.operationDetail || line.operationDetail || `#${line.sequenceNo}`}"`, allLines)
    }
    await line.update(data)
    return line
  }

  async deleteRouteCardLine(id) {
    const line = await this.findRouteCardLineById(id)
    await line.destroy()
    return { id }
  }

  /* ─────────── COMPLETION VALIDATION ─────────── */

  async countTestedSerials(rc, operationDetail) {
    if (!operationDetail) return 0
    const replacements = { operationDetail }
    const idClauses = []
    if (rc && rc.routeCardNo) {
      idClauses.push('i.route_card_no = :routeCardNo')
      replacements.routeCardNo = rc.routeCardNo
    }
    if (rc && rc.batchId) {
      idClauses.push('i.batch_id = :batchId')
      replacements.batchId = String(rc.batchId)
    }
    if (rc && rc.workOrderBatchNumber) {
      idClauses.push('i.batch_number = :batchNumber')
      replacements.batchNumber = rc.workOrderBatchNumber
    }
    if (idClauses.length === 0) return 0
    const plantScope = getPlantSqlFilter('i.plant_id')
    const sql = `
      SELECT COUNT(DISTINCT r.serial_number)::int AS cnt
      FROM inspection_readings r
      INNER JOIN inprocess_inspections i ON i.inspection_no = r.inspection_no
      WHERE r.deleted_at IS NULL
        AND i.deleted_at IS NULL
        AND r.inspection_type = 'In-process'
        AND i.operation_detail = :operationDetail${plantScope.clause}
        AND (${idClauses.join(' OR ')})
    `
    const [rows] = await sequelize.query(sql, { replacements: { ...replacements, ...plantScope.replacements } })
    return Number(rows?.[0]?.cnt || 0)
  }

  async countFinalTestedSerials(rc) {
    if (!rc || !rc.workOrderBatchNumber) return 0
    const plantScope = getPlantSqlFilter('f.plant_id')
    const sql = `
      SELECT COUNT(DISTINCT r.serial_number)::int AS cnt
      FROM inspection_readings r
      INNER JOIN final_inspections f ON f.inspection_no = r.inspection_no
      WHERE r.deleted_at IS NULL
        AND f.deleted_at IS NULL
        AND r.inspection_type = 'Final'
        AND f.work_order_batch_number = :batchNumber${plantScope.clause}
    `
    const [rows] = await sequelize.query(sql, { replacements: { batchNumber: rc.workOrderBatchNumber, ...plantScope.replacements } })
    return Number(rows?.[0]?.cnt || 0)
  }

  assertSingleFinalLine(lines) {
    const finals = (lines || []).filter((l) => l && l.isFinalInspection)
    if (finals.length > 1) {
      throw new AppError(400, 'Only one final inspection process is allowed per route card.')
    }
  }

  assertFinalUnlocked(line, allLines, label) {
    if (!line.isFinalInspection) return
    const pending = (allLines || []).filter((l) => !l.isFinalInspection && (l.status || 'Pending') !== 'Completed')
    if (pending.length > 0) {
      const names = pending.map((l) => `"${l.operationDetail || `#${l.sequenceNo}`}"`).join(', ')
      throw new AppError(400, `Complete all other processes before final inspection process "${line.operationDetail || label}". Pending: ${names}.`)
    }
  }

  assertQtyReady(line, label) {
    const accRaw = line.acceptedQty
    const rejRaw = line.rejectedQty
    const accMissing = accRaw === null || accRaw === undefined || accRaw === ''
    const rejMissing = rejRaw === null || rejRaw === undefined || rejRaw === ''
    if (accMissing) {
      throw new AppError(400, `${label}: Accepted Quantity is required before marking this process as Completed.`)
    }
    const acc = Number(accRaw)
    const rej = rejMissing ? 0 : Number(rejRaw)
    if (!Number.isFinite(acc) || acc < 0) {
      throw new AppError(400, `${label}: Accepted Quantity must be a non-negative number.`)
    }
    if (!Number.isFinite(rej) || rej < 0) {
      throw new AppError(400, `${label}: Rejected Quantity must be a non-negative number.`)
    }
    if (rej > 0 && !(line.rejectionRemarks && String(line.rejectionRemarks).trim())) {
      throw new AppError(400, `${label}: Rejection Remarks is required when Rejected Quantity is more than 0.`)
    }
  }

  async assertLineReady(rc, line, label, allLines = null) {
    if (!line || line.status !== 'Completed') return
    if (line.isFinalInspection) this.assertFinalUnlocked(line, allLines || [], label)
    this.assertQtyReady(line, label)
    const tested = line.isFinalInspection
      ? await this.countFinalTestedSerials(rc)
      : await this.countTestedSerials(rc, line.operationDetail)
    if (tested < 1) {
      throw new AppError(400, line.isFinalInspection
        ? `${label}: Please complete final inspection and test at least one serial number for this process and batch before marking status Completed.`
        : `${label}: Complete in-process inspection or test at least one serial number for this process and batch before marking status Completed.`)
    }
  }

  async assertCompletionGate(rc, effectiveLines, headerStatus, options = {}) {
    const list = Array.isArray(effectiveLines) ? effectiveLines : []
    const headerCompleting = headerStatus === 'Completed'
    if (headerCompleting) {
      if (list.length === 0) {
        throw new AppError(400, 'Route card cannot be marked Completed without any processes.')
      }
      for (const line of list) {
        if (line.status !== 'Completed') {
          throw new AppError(400, `Route card cannot be marked Completed while process "${line.operationDetail || `#${line.sequenceNo}`}" is ${line.status || 'Pending'}. All processes must be Completed first.`)
        }
      }
    }
    const candidates = list.filter((line) => {
      if (line.status !== 'Completed') return false
      if (headerCompleting) return true
      if (!options.validateCompletedLines) return false
      if (options.transitioningOnly) {
        return !line._prevStatus || line._prevStatus !== 'Completed'
      }
      return true
    })
    const seen = new Set()
    for (const line of candidates) {
      const key = line.id || `${line.sequenceNo}-${line.operationDetail}`
      if (seen.has(key)) continue
      seen.add(key)
      await this.assertLineReady(rc, line, `Process "${line.operationDetail || `#${line.sequenceNo}`}"`, list)
    }
  }

  /* ─────────── MACHINE SCHEDULE ─────────── */

  async findAllMachineSchedules(query) {
    const { search, machineName, status, page = 1, limit = 50 } = query
    const where = {}
    if (search) {
      where[Op.or] = [
        { scheduleId: { [Op.iLike]: `%${search}%` } },
        { machineName: { [Op.iLike]: `%${search}%` } },
        { workOrderBatchNumber: { [Op.iLike]: `%${search}%` } },
      ]
    }
    if (machineName) where.machineName = { [Op.iLike]: `%${machineName}%` }
    if (status) where.status = status
    const offset = (page - 1) * limit
    const { rows, count } = await MachineSchedule.findAndCountAll({ where, offset, limit: parseInt(limit), order: [['createdAt', 'DESC']] })
    return { data: rows, total: count, page: parseInt(page), limit: parseInt(limit) }
  }

  normalizeOperationDetail(value) {
    return String(value || '').trim().toLowerCase().replace(/\s+/g, ' ')
  }

  async syncScheduledMachine(schedule, options = {}) {
    const batchNumber = String(schedule.workOrderBatchNumber || '').trim()
    const operationDetail = this.normalizeOperationDetail(schedule.operationDetail)
    const machineName = String(schedule.machineName || '').trim()
    if (!batchNumber || !operationDetail || !machineName) return 0

    const { transaction } = options
    const batches = await Batch.findAll({ where: { batchNumber }, attributes: ['id'], transaction })
    const batchIds = batches.map((b) => b.id)
    const cardWhere = batchIds.length
      ? { [Op.or]: [{ workOrderBatchNumber: batchNumber }, { batchId: { [Op.in]: batchIds } }] }
      : { workOrderBatchNumber: batchNumber }
    const cards = await RouteCard.findAll({ where: cardWhere, attributes: ['id'], transaction })
    if (!cards.length) return 0

    const lines = await RouteCardLine.findAll({
      where: { routeCardId: { [Op.in]: cards.map((c) => c.id) } },
      transaction,
    })
    const matching = lines.filter((line) => this.normalizeOperationDetail(line.operationDetail) === operationDetail)
    let updated = 0
    for (const line of matching) {
      if (line.machineAssigned === machineName) continue
      await line.update({ machineAssigned: machineName }, { transaction })
      updated += 1
    }
    return updated
  }

  async createMachineSchedule(data) {
    const schedule = await sequelize.transaction(async (transaction) => {
      const created = await MachineSchedule.create(data, { transaction })
      await this.syncScheduledMachine(created, { transaction })
      return created
    })
    await Promise.all([
      cacheInvalidatePattern('production:machine-schedules'),
      cacheInvalidatePattern('production:route-cards'),
      cacheInvalidatePattern('production:route-card-lines'),
    ])
    return schedule
  }

  async findMachineScheduleById(id, options = {}) {
    const schedule = await MachineSchedule.findByPk(id, options)
    if (!schedule) throw new NotFoundError('Machine Schedule')
    return schedule
  }

  async updateMachineSchedule(id, data) {
    const schedule = await sequelize.transaction(async (transaction) => {
      const existing = await this.findMachineScheduleById(id, { transaction })
      await existing.update(data, { transaction })
      await existing.reload({ transaction })
      await this.syncScheduledMachine(existing, { transaction })
      return existing
    })
    await Promise.all([
      cacheInvalidatePattern('production:machine-schedules'),
      cacheInvalidatePattern('production:route-cards'),
      cacheInvalidatePattern('production:route-card-lines'),
    ])
    return schedule
  }

  async deleteMachineSchedule(id) {
    const schedule = await this.findMachineScheduleById(id)
    await schedule.destroy()
    return { id }
  }

  /* ─────────── LOG ENTRY ─────────── */

  async findAllLogEntries(query) {
    const { search, routeCardNo, operatorName, page = 1, limit = 50 } = query
    const where = {}
    if (search) {
      where[Op.or] = [
        { logNo: { [Op.iLike]: `%${search}%` } },
        { routeCardNo: { [Op.iLike]: `%${search}%` } },
        { operatorName: { [Op.iLike]: `%${search}%` } },
      ]
    }
    if (routeCardNo) where.routeCardNo = { [Op.iLike]: `%${routeCardNo}%` }
    if (operatorName) where.operatorName = { [Op.iLike]: `%${operatorName}%` }
    const offset = (page - 1) * limit
    const { rows, count } = await LogEntry.findAndCountAll({ where, offset, limit: parseInt(limit), order: [['createdAt', 'DESC']] })
    return { data: rows, total: count, page: parseInt(page), limit: parseInt(limit) }
  }

  async batchTargetFor(routeCardNo) {
    const rc = await RouteCard.findOne({ where: { routeCardNo } })
    if (!rc) return null
    const batch = rc.batchId
      ? await Batch.findByPk(rc.batchId)
      : rc.workOrderBatchNumber
        ? await Batch.findOne({ where: { batchNumber: rc.workOrderBatchNumber } })
        : null
    if (!batch || !batch.batchQuantity) return null
    const target = Number(batch.batchQuantity)
    return Number.isFinite(target) && target > 0 ? target : null
  }

  async assertFinalLogQaGate(data) {
    if (!data.routeCardNo || !data.operationDetail) return
    const rc = await RouteCard.findOne({ where: { routeCardNo: data.routeCardNo } })
    if (!rc) return
    const lines = await RouteCardLine.findAll({ where: { routeCardId: rc.id } })
    const finalLine = lines.find((l) => l.isFinalInspection === true)
    if (!finalLine || data.operationDetail !== finalLine.operationDetail) return
    const bns = []
    if (rc.workOrderBatchNumber) bns.push(rc.workOrderBatchNumber)
    if (rc.batchId) {
      const batch = await Batch.findByPk(rc.batchId)
      if (batch && batch.batchNumber && !bns.includes(batch.batchNumber)) bns.push(batch.batchNumber)
    }
    if (bns.length) {
      const bnConds = bns.map((_, i) => `work_order_batch_number = :bn${i}`).join(' OR ')
      const bnRepl = {}
      bns.forEach((b, i) => { bnRepl[`bn${i}`] = b })
      const plantScope = getPlantSqlFilter('plant_id')
      const [fiRows] = await sequelize.query(
        `SELECT 1 FROM final_inspections
         WHERE status = 'Completed' AND deleted_at IS NULL${plantScope.clause}
           AND (${bnConds})
         LIMIT 1`,
        { replacements: { ...bnRepl, ...plantScope.replacements } }
      )
      if (!fiRows.length) {
        throw new AppError(400, 'Complete final inspection first, then enter the log for this process.')
      }
    }
    const logs = await LogEntry.findAll({ where: { routeCardNo: data.routeCardNo } })
    const qaDone = new Set(logs.filter((l) => (l.qaBy || '').trim()).map((l) => l.operationDetail))
    const missing = lines.filter((l) => l.isFinalInspection !== true && !qaDone.has(l.operationDetail))
    if (missing.length) {
      const names = missing.map((l) => `"${l.operationDetail || `#${l.sequenceNo}`}"`).join(', ')
      throw new AppError(400, `QA must be submitted for ${names} before logging the final inspection process.`)
    }
  }

  async createLogEntry(data) {
    if (!data.quantityProduced || data.quantityProduced <= 0) {
      throw new AppError(400, 'Quantity produced must be more than 0')
    }
    await this.assertFinalLogQaGate(data)
    const target = await this.batchTargetFor(data.routeCardNo)
    if (target != null) {
      const entries = await LogEntry.findAll({ where: { routeCardNo: data.routeCardNo } })
      const produced = entries
        .filter((e) => e.operationDetail === data.operationDetail)
        .reduce((sum, e) => sum + (e.quantityProduced || 0), 0)
      const remaining = target - produced
      if (data.quantityProduced > remaining) {
        throw new AppError(400, `Quantity produced (${data.quantityProduced}) exceeds the remaining batch target for this operation (${remaining}). Max ${remaining} allowed.`)
      }
    }
    const logNo = data.logNo || await this.nextLogNo(data.date)
    const entry = await LogEntry.create({ ...data, logNo })
    await this.syncProcessStatus(entry)
    await Promise.all([
      cacheInvalidatePattern('production:machine-schedules'),
      cacheInvalidatePattern('production:route-cards'),
      cacheInvalidatePattern('production:route-card-lines'),
    ])
    return entry
  }

  async nextLogNo(date) {
    const d = (date || new Date().toISOString().slice(0, 10)).replace(/-/g, '')
    const plantCode = getPlantCode()
    const prefix = `${plantCode ? `${plantCode}-` : ''}LOG-${d}-`
    const latest = await LogEntry.findOne({ where: { logNo: { [Op.like]: `${prefix}%` } }, order: [['logNo', 'DESC']], paranoid: false })
    const num = latest ? (parseInt(String(latest.logNo).split('-').pop() || '0', 10) + 1) : 1
    return `${prefix}${String(num).padStart(3, '0')}`
  }

  async syncProcessStatus(entry) {
    const { routeCardNo } = entry
    const rc = await RouteCard.findOne({ where: { routeCardNo } })
    if (!rc) return
    const target = await this.batchTargetFor(routeCardNo)
    const allEntries = await LogEntry.findAll({ where: { routeCardNo } })
    const lines = await RouteCardLine.findAll({ where: { routeCardId: rc.id } })
    for (const line of lines) {
      // Never reopen a line that was already marked Completed (log QA / late logs must not revert it)
      if (line.status === 'Completed') continue
      const produced = allEntries
        .filter((e) => e.operationDetail === line.operationDetail)
        .reduce((sum, e) => sum + (e.quantityProduced || 0), 0)
      let lineStatus = target != null && produced >= target ? 'Completed' : produced > 0 ? 'In Progress' : 'Pending'
      await line.update({ status: lineStatus })
    }
    const headerStatus = lines.length > 0 && lines.every((l) => l.status === 'Completed')
      ? 'Completed'
      : lines.some((l) => l.status === 'In Progress')
        ? 'In Progress'
        : lines.some((l) => l.status === 'On Hold')
          ? 'On Hold'
          : 'Pending'
    await RouteCard.update({ status: headerStatus }, { where: { id: rc.id } })
    const allSchedules = await MachineSchedule.findAll({ where: { workOrderBatchNumber: rc.workOrderBatchNumber || null } })
    for (const schedule of allSchedules) {
      const matchingLine = lines.find((l) => l.operationDetail === schedule.operationDetail)
      if (matchingLine) {
        const machineStatus = matchingLine.status === 'Completed' ? 'Completed'
          : matchingLine.status === 'In Progress' ? 'In Progress'
            : 'Scheduled'
        if (schedule.status !== machineStatus) {
          await schedule.update({ status: machineStatus })
        }
      }
    }
  }

  async findLogEntryById(id) {
    const entry = await LogEntry.findByPk(id)
    if (!entry) throw new NotFoundError('Log Entry')
    return entry
  }

  async updateLogEntry(id, data) {
    const entry = await this.findLogEntryById(id)
    const qaFields = ['acceptedQty', 'quantityRejected', 'rejectionReason', 'remarks', 'qaBy', 'qaAt']
    const forbidden = Object.keys(data).filter((k) => !qaFields.includes(k))
    if (forbidden.length > 0) {
      throw new AppError(400, `Log entry details (${forbidden.join(', ')}) cannot be changed after the entry is saved. Add a new entry or enter QA details instead.`)
    }
    const accepted = data.acceptedQty ?? entry.acceptedQty ?? 0
    const rejected = data.quantityRejected ?? entry.quantityRejected ?? 0
    if (accepted < 0 || rejected < 0) {
      throw new AppError(400, 'Accepted and rejected quantities cannot be negative')
    }
    if (accepted + rejected > entry.quantityProduced) {
      throw new AppError(400, `Accepted + Rejected (${accepted + rejected}) exceeds Quantity Produced (${entry.quantityProduced}) for this log entry`)
    }
    if (rejected > 0 && !(data.rejectionReason ?? entry.rejectionReason)) {
      throw new AppError(400, 'Rejection reason is required when quantity is rejected')
    }
    await entry.update(data)
    return entry
  }

  async deleteLogEntry(id) {
    const entry = await this.findLogEntryById(id)
    await entry.destroy()
    await this.syncProcessStatus({ routeCardNo: entry.routeCardNo })
    await Promise.all([
      cacheInvalidatePattern('production:machine-schedules'),
      cacheInvalidatePattern('production:route-cards'),
      cacheInvalidatePattern('production:route-card-lines'),
    ])
    return { id }
  }

  /* ─────────── FIXTURE DETAIL ─────────── */

  async findAllFixtureDetails(query) {
    const { search, condition, page = 1, limit = 50 } = query
    const where = {}
    if (search) {
      where[Op.or] = [
        { fixtureId: { [Op.iLike]: `%${search}%` } },
        { fixtureName: { [Op.iLike]: `%${search}%` } },
        { linkedPartNumber: { [Op.iLike]: `%${search}%` } },
      ]
    }
    if (condition) where.condition = condition
    const offset = (page - 1) * limit
    const { rows, count } = await FixtureDetail.findAndCountAll({ where, offset, limit: parseInt(limit), order: [['createdAt', 'DESC']] })
    return { data: rows, total: count, page: parseInt(page), limit: parseInt(limit) }
  }

  async createFixtureDetail(data) {
    return FixtureDetail.create(data)
  }

  async findFixtureDetailById(id) {
    const detail = await FixtureDetail.findByPk(id)
    if (!detail) throw new NotFoundError('Fixture Detail')
    return detail
  }

  async updateFixtureDetail(id, data) {
    const detail = await this.findFixtureDetailById(id)
    await detail.update(data)
    return detail
  }

  async deleteFixtureDetail(id) {
    const detail = await this.findFixtureDetailById(id)
    await detail.destroy()
    return { id }
  }

  /* ─────────── BATCH ─────────── */

  async findAllBatches(query) {
    const { search, productId, page = 1, limit = 50 } = query
    const where = {}
    if (search) {
      where[Op.or] = [
        { batchNumber: { [Op.iLike]: `%${search}%` } },
        { productNo: { [Op.iLike]: `%${search}%` } },
        { challanNumber: { [Op.iLike]: `%${search}%` } },
        { heatCode: { [Op.iLike]: `%${search}%` } },
      ]
    }
    if (productId) where.productId = productId
    const offset = (page - 1) * limit
    const { rows, count } = await Batch.findAndCountAll({ where, offset, limit: parseInt(limit), order: [['createdAt', 'DESC']] })
    return { data: rows, total: count, page: parseInt(page), limit: parseInt(limit) }
  }

  async createBatch(data) {
    await this.assertBatchQuantityWithinWorkOrder(data.workOrderId, data.batchQuantity)
    data.unit = await this._canonicalProductUnit(data.productId, data.productNo, data.unit)
    return Batch.create(data)
  }

  async findBatchById(id) {
    const batch = await Batch.findByPk(id)
    if (!batch) throw new NotFoundError('Batch')
    return batch
  }

  /**
   * Batch quantities are planned against the work order quantity. The sum of
   * all (non-deleted) batches for a work order, including the one being saved,
   * must never exceed the work order quantity. Reads work_orders from the
   * shared database (owned by sales-service) without defining a duplicate model.
   */
  async assertBatchQuantityWithinWorkOrder(workOrderId, batchQuantity, excludeBatchId = null) {
    if (!workOrderId) return
    const newQty = Number(batchQuantity)
    if (!Number.isFinite(newQty) || newQty <= 0) return

    const plantScope = getPlantSqlFilter('plant_id')
    const [orders] = await sequelize.query(
      `SELECT quantity FROM work_orders WHERE id = :workOrderId AND deleted_at IS NULL${plantScope.clause} LIMIT 1`,
      { replacements: { workOrderId, ...plantScope.replacements } }
    )
    const workOrderQty = orders[0]?.quantity == null ? null : Number(orders[0].quantity)
    if (workOrderQty == null) return

    let sql = `SELECT COALESCE(SUM(batch_quantity::numeric), 0) AS allocated
               FROM production_batches
               WHERE work_order_id = :workOrderId
                 AND deleted_at IS NULL
                 AND batch_quantity ~ '^[0-9]+([.][0-9]+)?$'${plantScope.clause}`
    const replacements = { workOrderId, ...plantScope.replacements }
    if (excludeBatchId) {
      sql += ' AND id <> :excludeBatchId'
      replacements.excludeBatchId = excludeBatchId
    }
    const [rows] = await sequelize.query(sql, { replacements })
    const allocated = Number(rows[0]?.allocated || 0)

    if (allocated + newQty > workOrderQty) {
      const remaining = Math.max(0, workOrderQty - allocated)
      throw new AppError(
        400,
        `Batch quantity exceeds the work order quantity. Work order quantity is ${workOrderQty}; already allocated ${allocated}; remaining ${remaining}.`
      )
    }
  }

  /**
   * ERP lock: a batch is editable only while its route has not executed.
   * Once any process (route card line) on the batch's route card is Completed,
   * planning data (qty, series, challan, heat code, dates) is frozen — actuals
   * exist against it and editing would desync plan vs. execution.
   */
  async assertBatchRouteNotCompleted(batch, action = 'edit') {
    const rcs = await RouteCard.findAll({
      where: {
        [Op.or]: [
          { batchId: batch.id },
          { workOrderBatchNumber: batch.batchNumber },
        ],
      },
      attributes: ['id', 'routeCardNo'],
      paranoid: true,
    })
    if (!rcs.length) return
    const completedProcesses = await RouteCardLine.count({
      where: {
        routeCardId: { [Op.in]: rcs.map((r) => r.id) },
        status: 'Completed',
      },
      paranoid: true,
    })
    if (completedProcesses > 0) {
      throw new AppError(409, `Route card already started — not able to ${action} this batch.`)
    }
  }

  async updateBatch(id, data) {
    const batch = await this.findBatchById(id)
    await this.assertBatchRouteNotCompleted(batch)
    if (data.productId !== undefined || data.productNo !== undefined || data.unit !== undefined) {
      const productChanged = data.productId !== undefined || data.productNo !== undefined
      data.unit = await this._canonicalProductUnit(
        data.productId ?? batch.productId,
        data.productNo ?? batch.productNo,
        data.unit !== undefined ? data.unit : productChanged ? null : batch.unit
      )
    }
    const workOrderId = data.workOrderId !== undefined ? data.workOrderId : batch.workOrderId
    const batchQuantity = data.batchQuantity !== undefined ? data.batchQuantity : batch.batchQuantity
    await this.assertBatchQuantityWithinWorkOrder(workOrderId, batchQuantity, batch.id)
    await batch.update(data)
    return batch
  }

  async deleteBatch(id) {
    const batch = await this.findBatchById(id)
    await this.assertBatchRouteNotCompleted(batch, 'delete')
    await batch.destroy()
    return { id }
  }

  /* ─────────── TOOL ─────────── */

  async findAllTools(query) {
    const { search, operation, page = 1, limit = 50 } = query
    const where = {}
    if (search) {
      where[Op.or] = [
        { partNumber: { [Op.iLike]: `%${search}%` } },
        { description: { [Op.iLike]: `%${search}%` } },
        { preferredHolder: { [Op.iLike]: `%${search}%` } },
        { operation: { [Op.iLike]: `%${search}%` } },
      ]
    }
    if (operation) where.operation = { [Op.iLike]: `%${operation}%` }
    const offset = (page - 1) * limit
    const { rows, count } = await Tool.findAndCountAll({ where, offset, limit: parseInt(limit), order: [['createdAt', 'DESC']] })
    return { data: rows, total: count, page: parseInt(page), limit: parseInt(limit) }
  }

  async createTool(data) {
    return Tool.create(data)
  }

  async findToolById(id) {
    const tool = await Tool.findByPk(id)
    if (!tool) throw new NotFoundError('Tool')
    return tool
  }

  async updateTool(id, data) {
    const tool = await this.findToolById(id)
    await tool.update(data)
    return tool
  }

  async deleteTool(id) {
    const tool = await this.findToolById(id)
    await tool.destroy()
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

    const [rcTotal, rcStatus, rcMonth, msTotal, msStatus, logTotal, logMonth] = await Promise.all([
      RouteCard.count({ where: dateWhere }),
      RouteCard.findAll({ attributes: ['status', [sequelize.fn('COUNT', sequelize.col('id')), 'count']], where: dateWhere, group: ['status'], raw: true }),
      RouteCard.findAll({ attributes: monthGroup('date_created'), where: dateWhere, group: [sequelize.fn('date_trunc', 'month', sequelize.col('date_created'))], raw: true }),
      MachineSchedule.count({ where: dateWhere }),
      MachineSchedule.findAll({ attributes: ['status', [sequelize.fn('COUNT', sequelize.col('id')), 'count']], where: dateWhere, group: ['status'], raw: true }),
      LogEntry.count({ where: dateWhere }),
      LogEntry.findAll({ attributes: monthGroup('date'), where: dateWhere, group: [sequelize.fn('date_trunc', 'month', sequelize.col('date'))], raw: true }),
    ])

    const byStatus = (rows) => rows.map((r) => ({ status: r.status, count: Number(r.count) }))

    return {
      routeCards: { total: rcTotal, byStatus: byStatus(rcStatus), byMonth: rcMonth },
      machineSchedules: { total: msTotal, byStatus: byStatus(msStatus) },
      logEntries: { total: logTotal, byMonth: logMonth },
    }
  }
}

module.exports = { ProductionService, productionService: new ProductionService() }
