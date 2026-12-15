const { Op } = require('sequelize')
const { sequelize, QualityPlan, QualityPlanLine, IncomingInspection, InprocessInspection, FinalInspection, InspectionReading, FAIReport, FAILine, FAIIndexPart, FAIMaterialProcess, DimensionReport, DimensionLine, Instrument, CalibrationPlan, CalibrationHistory, NonConformanceReport, CAPARecord, CustomerComplaint, PreventiveAction, EightDReport, EightDTeamMember, EightDIcaAction, EightDWhyRow, EightDCorrectiveAction, EightDSimilarProcess, FGCredit } = require('../models')
const { AppError, NotFoundError, ValidationError, getPlantCode, getPlantSqlFilter, createCachedResource, getRedisClient, decryptAssociations, decryptData, isEncrypted, resolveDocumentSeries } = require('@aerospace/shared-utils')

async function canonicalPartUnit(partNumber, unit = null) {
  if (!partNumber) return unit || null
  const [rows] = await sequelize.query(`
    SELECT part_no, unit
    FROM parts
    WHERE deleted_at IS NULL AND part_no = :partNumber
    LIMIT 1
  `, { replacements: { partNumber } })
  const part = rows?.[0]
  if (!part) return unit || null
  if (unit && String(unit) !== String(part.unit)) {
    throw new ValidationError(`Unit ${unit} does not match the part unit ${part.unit} for ${part.part_no}`)
  }
  return part.unit
}

const instrumentsCache = createCachedResource({ redisKey: 'quality:instruments', fetchFn: async () => {
  const { rows, count } = await Instrument.findAndCountAll({ order: [['createdAt', 'DESC']] })
  return { data: rows, total: count }
} })

const calibrationPlansCache = createCachedResource({ redisKey: 'quality:calibration-plans', fetchFn: async () => {
  const { rows, count } = await CalibrationPlan.findAndCountAll({ order: [['createdAt', 'DESC']] })
  return { data: rows, total: count }
} })

async function invalidateQualityCaches() {
  try {
    await instrumentsCache.invalidate()
    await calibrationPlansCache.invalidate()
  } catch (err) {
    console.error('quality cache invalidation error:', err.message)
  }
}

function balloonSortValue(value) {
  const match = String(value ?? '').match(/-?\d+(\.\d+)?/)
  return match ? parseFloat(match[0]) : Number.MAX_SAFE_INTEGER
}

function sortQualityPlanLines(lines) {
  return [...(lines || [])].sort((a, b) => {
    const sequence = (a.sequenceNo ?? 0) - (b.sequenceNo ?? 0)
    if (sequence) return sequence
    const created = new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
    if (created) return created
    return String(a.id || '').localeCompare(String(b.id || ''))
  })
}

function faiCharacteristicGroupKey(row) {
  const balloon = String(row.referenceLocation || '').trim()
  return balloon ? `balloon:${balloon.toLowerCase()}` : `char:${row.charNo ?? ''}`
}

function groupFaiCharacteristics(characteristics) {
  const map = new Map()
  for (const row of characteristics || []) {
    const key = faiCharacteristicGroupKey(row)
    let group = map.get(key)
    if (!group) {
      group = {
        key,
        referenceLocation: row.referenceLocation,
        characteristicDesignator: row.characteristicDesignator,
        engineeringRequirement: row.engineeringRequirement,
        lowerTol: row.lowerTol,
        upperTol: row.upperTol,
        inspectionMethod: row.inspectionMethod,
        rows: [],
      }
      map.set(key, group)
    }
    group.rows.push(row)
  }
  const groups = [...map.values()].sort(
    (a, b) => balloonSortValue(a.referenceLocation) - balloonSortValue(b.referenceLocation) ||
      String(a.referenceLocation || '').localeCompare(String(b.referenceLocation || ''))
  )
  const serialSet = new Set()
  let hasUnassigned = false
  for (const row of characteristics || []) {
    if (row.serialNumber) serialSet.add(row.serialNumber)
    else hasUnassigned = true
  }
  const serials = [...serialSet].sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))
  if (hasUnassigned) serials.push('')
  return { groups, serials: serials.length ? serials : [''] }
}

function readingResult(line, actual) {
  const basic = parseFloat(line.basicDimn)
  const lower = Math.abs(parseFloat(line.tolLower))
  const upper = Math.abs(parseFloat(line.tolUpper))
  const val = parseFloat(actual)
  if ([basic, lower, upper, val].some((n) => Number.isNaN(n))) return 'Pass'
  return val < basic - lower || val > basic + upper ? 'Fail' : 'Pass'
}

async function saveReadings(inspectionNo, inspectionType, lines, extra) {
  const readings = lines
    .filter((l) => {
      const v = l.actualValue === undefined || l.actualValue === null ? '' : String(l.actualValue).trim()
      const rm = l.remarks === undefined || l.remarks === null ? '' : String(l.remarks).trim()
      return v !== '' || rm !== ''
    })
    .map((l) => {
      const line = extra.planLines.find((p) => p.id === l.qualityPlanLineId)
      const result = line ? readingResult(line, l.actualValue) : 'Pass'
      return {
        inspectionNo,
        inspectionType,
        qualityPlanId: extra.planId,
        qualityPlanLineId: l.qualityPlanLineId,
        serialNumber: l.serialNumber,
        actualValue: l.actualValue,
        remarks: l.remarks || null,
        result,
      }
    })
  await InspectionReading.destroy({ where: { inspectionNo, inspectionType }, force: true })
  await InspectionReading.bulkCreate(readings)
  return readings
}

function derivedHeader(readings, type = 'In-process') {
  // Units = unique serials (one serial = one unit). Fall back to reading rows if no serials.
  const unitFail = new Map()
  readings.forEach((r, i) => {
    const key = r.serialNumber || `row-${i}`
    if (!unitFail.has(key)) unitFail.set(key, false)
    if (r.result === 'Fail') unitFail.set(key, true)
  })
  const units = [...unitFail.values()]
  const total = units.length
  const rejected = units.filter((f) => f).length
  const accepted = total - rejected
  return {
    quantityChecked: accepted,
    quantityInspected: total,
    quantityAccepted: accepted,
    quantityRejected: rejected,
    result: rejected > 0 ? 'Rejected' : 'Accepted',
    ...(type === 'Final' ? {} : {}),
  }
}

/* Manual accepted/rejected qty entry wins over readings-derived values.
   Rejected defaults to 0 when only accepted is entered. */
function applyManualQty(headerData, derived, { defaultsWhenEmpty = false } = {}) {
  const accRaw = headerData.quantityAccepted
  const hasManual = accRaw !== undefined && accRaw !== null && String(accRaw).trim() !== ''
  if (hasManual) {
    let rejRaw = headerData.quantityRejected
    if (rejRaw === undefined || rejRaw === null || String(rejRaw).trim() === '') rejRaw = 0
    const acc = Number(accRaw)
    const rej = Number(rejRaw)
    if (!Number.isFinite(acc) || acc < 0) throw new ValidationError('Accepted Quantity must be a number 0 or more')
    if (!Number.isFinite(rej) || rej < 0) throw new ValidationError('Rejected Quantity must be a number 0 or more')
    if (rej > 0 && !(headerData.rejectionReason && String(headerData.rejectionReason).trim())) {
      throw new ValidationError('Rejection reason is required when rejected quantity is more than 0')
    }
    Object.assign(headerData, {
      quantityChecked: acc + rej,
      quantityAccepted: acc,
      quantityRejected: rej,
      rejectionReason: headerData.rejectionReason || null,
      result: rej > 0 ? 'Rejected' : 'Accepted',
    })
    return
  }
  if (derived) {
    Object.assign(headerData, derived)
    return
  }
  if (defaultsWhenEmpty) {
    Object.assign(headerData, { quantityChecked: 0, quantityAccepted: 0, quantityRejected: 0, result: 'Accepted' })
  }
}

function assertReadingsComplete(lines, planLines) {
  if (!lines || !lines.length) throw new ValidationError('Cannot complete: no readings entered. Enter all readings or save as Draft.')
  const planIds = (planLines || []).map((l) => l.id)
  const serials = [...new Set(lines.map((l) => l.serialNumber).filter(Boolean))]
  if (!serials.length) throw new ValidationError('Cannot complete: no serial numbers entered. Add serials or save as Draft.')
  if (!planIds.length) throw new ValidationError('Quality plan has no inspection lines to complete')
  for (const s of serials) {
    const filled = new Set(lines.filter((l) => l.serialNumber === s && l.actualValue !== undefined && l.actualValue !== null && String(l.actualValue).trim() !== '').map((l) => l.qualityPlanLineId))
    const missing = planIds.filter((id) => !filled.has(id))
    if (missing.length) {
      throw new ValidationError(`Cannot complete: serial ${s} has ${missing.length} of ${planIds.length} readings missing. Enter all readings or save as Draft.`)
    }
  }
}

async function assertStoredReadingsComplete(inspectionNo, inspectionType, qpRef) {
  const plan = qpRef ? await QualityPlan.findOne({ where: { planId: qpRef } }) : null
  if (!plan) throw new ValidationError('Quality plan not found for this inspection')
  const planLines = await QualityPlanLine.findAll({ where: { qualityPlanId: plan.id } })
  const stored = await InspectionReading.findAll({ where: { inspectionNo, inspectionType } })
  const storedJson = stored.map((r) => r.toJSON())
  assertReadingsComplete(storedJson, planLines)
}

function withPlantPrefix(prefix) {
  const plantCode = getPlantCode()
  return plantCode ? `${plantCode}-${prefix}` : prefix
}

class QualityService {

  /* ─────────── QUALITY PLAN ─────────── */

  async nextPlanId() {
    const prefix = withPlantPrefix(`QP-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-`)
    const latest = await QualityPlan.findOne({ where: { planId: { [Op.like]: `${prefix}%` } }, order: [['planId', 'DESC']], paranoid: false })
    const num = latest ? (parseInt(String(latest.planId).split('-').pop() || '0', 10) + 1) : 1
    return `${prefix}${String(num).padStart(3, '0')}`
  }

  async findAllQualityPlans(query) {
    const { search, productPartNo, page = 1, limit = 50 } = query
    const where = {}
    if (search) {
      where[Op.or] = [
        { planId: { [Op.iLike]: `%${search}%` } },
        { productPartNo: { [Op.iLike]: `%${search}%` } },
        { processName: { [Op.iLike]: `%${search}%` } },
      ]
    }
    if (productPartNo) where.productPartNo = { [Op.iLike]: `%${productPartNo}%` }
    const offset = (page - 1) * limit
    const { rows, count } = await QualityPlan.findAndCountAll({
      where, offset, limit: parseInt(limit), order: [['createdAt', 'DESC']],
      include: [{ model: QualityPlanLine, as: 'lines' }],
    })
    const data = rows.map((r) => {
      const json = r.toJSON()
      const lines = sortQualityPlanLines(json.lines)
      return { ...json, lines, lineCount: lines.length }
    })
    return { data, total: count, page: parseInt(page), limit: parseInt(limit) }
  }

  async resolveFinalInspectionFromProcess(processId) {
    if (!processId) return null
    try {
      const plantScope = getPlantSqlFilter('plant_id')
      const [rows] = await sequelize.query(
        `SELECT is_final_inspection AS "isFinalInspection" FROM process_details WHERE id = :id AND deleted_at IS NULL${plantScope.clause}`,
        { replacements: { id: processId, ...plantScope.replacements } }
      )
      if (rows && rows.length) return rows[0].isFinalInspection === true
    } catch { /* process_details may not exist yet */ }
    return null
  }

  async maybeDecryptValue(value) {
    if (!value) return value
    try {
      return isEncrypted(String(value)) ? await decryptData(String(value)) : String(value)
    } catch {
      return String(value)
    }
  }

  async assertFinalInspectionRouteCardGate(headerData) {
    const bn = headerData.workOrderBatchNumber
    if (!bn) throw new ValidationError('Work order / batch number is required for final inspection')
    const rcScope = getPlantSqlFilter('rc.plant_id')
    const [rcs] = await sequelize.query(
      `SELECT rc.id, rc.route_card_no AS "routeCardNo", rc.batch_id AS "batchId"
       FROM route_cards rc
       WHERE rc.deleted_at IS NULL${rcScope.clause}
         AND (rc.work_order_batch_number = :bn
              OR rc.batch_id IN (SELECT id FROM production_batches WHERE batch_number = :bn${rcScope.clause}))
       ORDER BY rc.created_at DESC LIMIT 1`,
      { replacements: { bn, ...rcScope.replacements } }
    )
    if (!rcs || !rcs.length) {
      throw new ValidationError(`No route card found for batch "${bn}". Create a route card first.`)
    }
    const lineScope = getPlantSqlFilter('plant_id')
    const [lineRows] = await sequelize.query(
      `SELECT status, is_final_inspection AS "isFinalInspection", operation_detail AS "operationDetail" FROM route_card_lines WHERE route_card_id = :id AND deleted_at IS NULL${lineScope.clause}`,
      { replacements: { id: rcs[0].id, ...lineScope.replacements } }
    )
    const lines = []
    for (const row of lineRows) {
      lines.push({ ...row, operationDetail: await this.maybeDecryptValue(row.operationDetail) })
    }
    const finalLine = lines.find((l) => l.isFinalInspection === true)
    if (!finalLine) {
      throw new ValidationError('No Final Inspection process is marked on this route card. Mark one process as Final Inspection on the route card first.')
    }
    const norm = (s) => String(s || '').trim().toLowerCase()
    const nonFinal = lines.filter((l) => l.isFinalInspection !== true)
    const pending = nonFinal.filter((l) => (l.status || 'Pending') !== 'Completed')
    if (pending.length) {
      const names = pending.map((l) => `"${l.operationDetail || 'unknown'}"`).join(', ')
      throw new ValidationError(`These processes are not yet Completed on the route card: ${names}. Complete them before starting final inspection.`)
    }
    const ipiScope = getPlantSqlFilter('plant_id')
    const [ipiRows] = await sequelize.query(
      `SELECT operation_detail AS "operationDetail", qp_ref AS "qpRef" FROM inprocess_inspections
       WHERE deleted_at IS NULL${ipiScope.clause} AND status = 'Completed'
         AND (batch_number = :bn OR batch_id = :bid)`,
      { replacements: { bn, bid: String(rcs[0].batchId || ''), ...ipiScope.replacements } }
    )
    const doneOps = new Set()
    for (const row of ipiRows) {
      if (row.operationDetail) doneOps.add(norm(row.operationDetail))
      else if (row.qpRef) {
        const planScope = getPlantSqlFilter('plant_id')
        const [plans] = await sequelize.query(
          `SELECT process_name AS "processName" FROM quality_plans WHERE plan_id = :pid AND deleted_at IS NULL${planScope.clause}`,
          { replacements: { pid: row.qpRef, ...planScope.replacements } }
        )
        if (plans && plans[0]?.processName) doneOps.add(norm(plans[0].processName))
      }
    }
    const missingIpi = nonFinal.filter((l) => !l.operationDetail || !doneOps.has(norm(l.operationDetail)))
    if (missingIpi.length) {
      const names = missingIpi.map((l) => `"${l.operationDetail || 'unknown'}"`).join(', ')
      throw new ValidationError(`In-process inspection is not Completed for: ${names}. Complete it under Quality → In-process Inspection.`)
    }
    const logScope = getPlantSqlFilter('plant_id')
    const [logRows] = await sequelize.query(
      `SELECT operation_detail AS "operationDetail", qa_by AS "qaBy" FROM log_entries WHERE route_card_no = :rcNo AND deleted_at IS NULL${logScope.clause}`,
      { replacements: { rcNo: rcs[0].routeCardNo, ...logScope.replacements } }
    )
    const qaDone = new Set()
    for (const row of logRows) {
      const op = await this.maybeDecryptValue(row.operationDetail)
      const qa = await this.maybeDecryptValue(row.qaBy)
      if (op && qa && String(qa).trim()) qaDone.add(norm(op))
    }
    const missingQa = nonFinal.filter((l) => !l.operationDetail || !qaDone.has(norm(l.operationDetail)))
    if (missingQa.length) {
      const names = missingQa.map((l) => `"${l.operationDetail || 'unknown'}"`).join(', ')
      throw new ValidationError(`QA is not submitted on the log entries for: ${names}. Submit QA under Production → Log Entry.`)
    }
  }

  async createQualityPlan(data) {
    const { lines = [], ...headerData } = data
    if (!headerData.planId) headerData.planId = await this.nextPlanId()
    const fromProcess = await this.resolveFinalInspectionFromProcess(headerData.processId)
    if (fromProcess === true) headerData.finalInspection = true
    const plan = await QualityPlan.create(headerData)
    if (lines.length) {
      await QualityPlanLine.bulkCreate(lines.map((l, sequenceNo) => ({ ...l, qualityPlanId: plan.id, sequenceNo })))
    }
    return this.findQualityPlanById(plan.id)
  }

  async findQualityPlanById(id) {
    const plan = await QualityPlan.findByPk(id)
    if (!plan) throw new NotFoundError('Quality Plan')
    const lines = await QualityPlanLine.findAll({
      where: { qualityPlanId: id },
      order: [['sequenceNo', 'ASC'], ['createdAt', 'ASC'], ['id', 'ASC']],
    })
    const json = plan.toJSON()
    return { ...json, lines, lineCount: lines.length }
  }

  async updateQualityPlan(id, data) {
    const { lines, ...headerData } = data
    const plan = await QualityPlan.findByPk(id)
    if (!plan) throw new NotFoundError('Quality Plan')
    if (headerData.processId !== undefined) {
      const fromProcess = await this.resolveFinalInspectionFromProcess(headerData.processId ?? plan.processId)
      if (fromProcess === true) headerData.finalInspection = true
    }
    await plan.update(headerData)
    if (lines) {
      await QualityPlanLine.destroy({ where: { qualityPlanId: id } })
      await QualityPlanLine.bulkCreate(lines.map((l, sequenceNo) => ({ ...l, qualityPlanId: id, sequenceNo })))
    }
    return this.findQualityPlanById(id)
  }

  async deleteQualityPlan(id) {
    const plan = await QualityPlan.findByPk(id)
    if (!plan) throw new NotFoundError('Quality Plan')
    await QualityPlanLine.destroy({ where: { qualityPlanId: id } })
    await plan.destroy()
    return { id }
  }

  /* ─────────── INCOMING INSPECTION ─────────── */

  async findAllIncomingInspections(query) {
    const { search, supplierName, result, page = 1, limit = 50 } = query
    const where = {}
    if (search) {
      where[Op.or] = [
        { inspectionNo: { [Op.iLike]: `%${search}%` } },
        { supplierName: { [Op.iLike]: `%${search}%` } },
        { partNumber: { [Op.iLike]: `%${search}%` } },
      ]
    }
    if (supplierName) where.supplierName = { [Op.iLike]: `%${supplierName}%` }
    if (result) where.result = result
    const offset = (page - 1) * limit
    const { rows, count } = await IncomingInspection.findAndCountAll({
      where, offset, limit: parseInt(limit), order: [['createdAt', 'DESC']],
      include: [{ model: InspectionReading, as: 'readings', where: { inspectionType: 'Incoming' }, required: false }],
    })
    return { data: rows, total: count, page: parseInt(page), limit: parseInt(limit) }
  }

  async createIncomingInspection(data) {
    const { lines, ...headerData } = data
    const inspectedQty = Number(headerData.quantityInspected) || 0
    const acceptedQty = Number(headerData.quantityAccepted) || 0
    const rejectedQty = Number(headerData.quantityRejected) || 0
    if (acceptedQty + rejectedQty > inspectedQty) {
      throw new ValidationError('Accepted + rejected cannot exceed inspected quantity')
    }
    if (lines && lines.length) {
      const plan = await QualityPlan.findByPk(lines[0].qualityPlanId)
      if (!plan) throw new ValidationError('Quality plan not found for the selected lines')
      const planLines = await QualityPlanLine.findAll({ where: { qualityPlanId: plan.id } })
      const readings = await saveReadings(headerData.inspectionNo, 'Incoming', lines, { planId: plan.id, planLines })
      const rejectedQty = Number(headerData.quantityRejected) || 0
      headerData.result = readings.some((r) => r.result === 'Fail')
        ? 'Rejected'
        : rejectedQty > 0
          ? 'Accepted with Deviation'
          : 'Accepted'
    }
    headerData.unit = await canonicalPartUnit(headerData.partNumber, headerData.unit)
    const insp = await IncomingInspection.create(headerData)
    // Auto-create NCR if inspection failed
    await this.maybeCreateNCRFromIncomingInspection(insp)
    return this.findIncomingInspectionById(insp.id)
  }

  async findIncomingInspectionById(id) {
    const insp = await IncomingInspection.findByPk(id, {
      include: [{ model: InspectionReading, as: 'readings', where: { inspectionType: 'Incoming' }, required: false }],
    })
    if (!insp) throw new NotFoundError('Incoming Inspection')
    return insp
  }

  async updateIncomingInspection(id, data) {
    const { lines, ...headerData } = data
    const insp = await this.findIncomingInspectionById(id)
    const inspectedQty = Number(headerData.quantityInspected ?? insp.quantityInspected) || 0
    const acceptedQty = Number(headerData.quantityAccepted ?? insp.quantityAccepted) || 0
    const rejectedQty = Number(headerData.quantityRejected ?? insp.quantityRejected) || 0
    if (acceptedQty + rejectedQty > inspectedQty) {
      throw new ValidationError('Accepted + rejected cannot exceed inspected quantity')
    }
    if (lines && lines.length) {
      const plan = await QualityPlan.findByPk(lines[0].qualityPlanId)
      if (!plan) throw new ValidationError('Quality plan not found for the selected lines')
      const planLines = await QualityPlanLine.findAll({ where: { qualityPlanId: plan.id } })
      const readings = await saveReadings(insp.inspectionNo, 'Incoming', lines, { planId: plan.id, planLines })
      const rejectedQty = Number(headerData.quantityRejected) || 0
      headerData.result = readings.some((r) => r.result === 'Fail')
        ? 'Rejected'
        : rejectedQty > 0
          ? 'Accepted with Deviation'
          : 'Accepted'
    } else if (lines && !lines.length) {
      await InspectionReading.destroy({ where: { inspectionNo: insp.inspectionNo, inspectionType: 'Incoming' }, force: true })
    }
    headerData.unit = await canonicalPartUnit(headerData.partNumber || insp.partNumber, headerData.unit || insp.unit)
    await insp.update(headerData)
    // Auto-create NCR if inspection failed
    await this.maybeCreateNCRFromIncomingInspection(insp)
    return this.findIncomingInspectionById(id)
  }

  async deleteIncomingInspection(id) {
    const insp = await this.findIncomingInspectionById(id)
    await InspectionReading.destroy({ where: { inspectionNo: insp.inspectionNo, inspectionType: 'Incoming' }, force: true })
    await insp.destroy()
    return { id }
  }

  /* ─────────── INPROCESS INSPECTION ─────────── */

  async findAllInprocessInspections(query) {
    const { search, routeCardNo, batchId, operationDetail, result, page = 1, limit = 50 } = query
    const where = {}
    if (search) {
      where[Op.or] = [
        { inspectionNo: { [Op.iLike]: `%${search}%` } },
        { routeCardNo: { [Op.iLike]: `%${search}%` } },
        { partNumber: { [Op.iLike]: `%${search}%` } },
      ]
    }
    if (routeCardNo) where.routeCardNo = { [Op.iLike]: `%${routeCardNo}%` }
    if (batchId) where.batchId = batchId
    if (operationDetail) where.operationDetail = operationDetail
    if (result) where.result = result
    const offset = (page - 1) * limit
    const { rows, count } = await InprocessInspection.findAndCountAll({
      where, offset, limit: parseInt(limit), order: [['createdAt', 'DESC']],
      include: [{ model: InspectionReading, as: 'readings', where: { inspectionType: 'In-process' }, required: false }],
    })
    return { data: rows, total: count, page: parseInt(page), limit: parseInt(limit) }
  }

  async createInprocessInspection(data) {
    const { lines, ...headerData } = data
    let derived = null
    if (lines && lines.length) {
      const plan = await QualityPlan.findByPk(lines[0].qualityPlanId)
      const planLines = plan ? await QualityPlanLine.findAll({ where: { qualityPlanId: plan.id } }) : []
      if (!plan) throw new ValidationError('Quality plan not found for the selected lines')
      if (headerData.status === 'Completed') assertReadingsComplete(lines, planLines)
      const readings = await saveReadings(headerData.inspectionNo, "In-process", lines, { planId: plan.id, planLines })
      derived = derivedHeader(readings, "In-process")
    }
    applyManualQty(headerData, derived, { defaultsWhenEmpty: true })
    const insp = await InprocessInspection.create(headerData)
    // Auto-create NCR if inspection failed
    await this.maybeCreateNCRFromInprocessInspection(insp)
    return this.findInprocessInspectionById(insp.id)
  }

  async findInprocessInspectionById(id) {
    const insp = await InprocessInspection.findByPk(id, {
      include: [{ model: InspectionReading, as: 'readings', where: { inspectionType: 'In-process' }, required: false }],
    })
    if (!insp) throw new NotFoundError('Inprocess Inspection')
    return insp
  }

  async updateInprocessInspection(id, data) {
    const { lines, ...headerData } = data
    const insp = await this.findInprocessInspectionById(id)
    let derived = null
    if (lines && lines.length) {
      const plan = await QualityPlan.findByPk(lines[0].qualityPlanId)
      const planLines = plan ? await QualityPlanLine.findAll({ where: { qualityPlanId: plan.id } }) : []
      if (!plan) throw new ValidationError('Quality plan not found for the selected lines')
      if ((headerData.status ?? insp.status) === 'Completed') assertReadingsComplete(lines, planLines)
      const readings = await saveReadings(insp.inspectionNo, "In-process", lines, { planId: plan.id, planLines })
      derived = derivedHeader(readings, "In-process")
    } else if ((headerData.status ?? insp.status) === 'Completed') {
      await assertStoredReadingsComplete(insp.inspectionNo, 'In-process', insp.qpRef)
    }
    applyManualQty(headerData, derived)
    await insp.update(headerData)
    // Auto-create NCR if inspection failed
    await this.maybeCreateNCRFromInprocessInspection(insp)
    return this.findInprocessInspectionById(id)
  }

  async deleteInprocessInspection(id) {
    const insp = await this.findInprocessInspectionById(id)
    await InspectionReading.destroy({ where: { inspectionNo: insp.inspectionNo, inspectionType: 'In-process' }, force: true })
    await insp.destroy()
    return { id }
  }

  /* ─────────── FINAL INSPECTION ─────────── */

  async assertSerialsNotTestedInInprocess(qpRef, batchNumber, lines) {
    if (!lines || !lines.length) return
    const serials = [...new Set(lines.map((l) => l.serialNumber).filter(Boolean))]
    if (!serials.length) return
    const incWhere = batchNumber ? { batchNumber } : (qpRef ? { qpRef } : null)
    if (!incWhere) return
    const dups = await InspectionReading.findAll({
      where: { serialNumber: { [Op.in]: serials }, inspectionType: 'In-process' },
      include: [{
        model: InprocessInspection, as: 'inprocess',
        where: incWhere,
        required: true,
      }],
    })
    if (dups.length) {
      const found = [...new Set(dups.map((r) => r.serialNumber))]
      throw new ValidationError(`Serial number(s) ${found.join(', ')} already tested in in-process inspection. Use different serial numbers for final inspection.`)
    }
  }

  async findAllFinalInspections(query) {
    const { search, workOrderBatchNumber, result, page = 1, limit = 50 } = query
    const where = {}
    if (search) {
      where[Op.or] = [
        { inspectionNo: { [Op.iLike]: `%${search}%` } },
        { workOrderBatchNumber: { [Op.iLike]: `%${search}%` } },
        { partNumber: { [Op.iLike]: `%${search}%` } },
      ]
    }
    if (workOrderBatchNumber) where.workOrderBatchNumber = { [Op.iLike]: `%${workOrderBatchNumber}%` }
    if (result) where.result = result
    const offset = (page - 1) * limit
    const { rows, count } = await FinalInspection.findAndCountAll({
      where, offset, limit: parseInt(limit), order: [['createdAt', 'DESC']],
      include: [{ model: InspectionReading, as: 'readings', where: { inspectionType: 'Final' }, required: false }],
    })
    return { data: rows, total: count, page: parseInt(page), limit: parseInt(limit) }
  }

  async createFinalInspection(data) {
    const { lines, ...headerData } = data
    await this.assertFinalInspectionRouteCardGate(headerData)
    await this.assertSerialsNotTestedInInprocess(headerData.qpRef, headerData.workOrderBatchNumber || null, lines)
    let derived = null
    if (lines && lines.length) {
      const plan = await QualityPlan.findByPk(lines[0].qualityPlanId)
      const planLines = plan ? await QualityPlanLine.findAll({ where: { qualityPlanId: plan.id } }) : []
      if (!plan) throw new ValidationError('Quality plan not found for the selected lines')
      if (headerData.status === 'Completed') assertReadingsComplete(lines, planLines)
      const readings = await saveReadings(headerData.inspectionNo, "Final", lines, { planId: plan.id, planLines })
      derived = derivedHeader(readings, "Final")
    }
    if (derived) headerData.quantityInspected = derived.quantityInspected
    applyManualQty(headerData, derived)
    if (headerData.quantityInspected == null) {
      headerData.quantityInspected = Number(headerData.quantityAccepted || 0) + Number(headerData.quantityRejected || 0)
    }
    if (!headerData.result) headerData.result = 'Accepted'
    const insp = await FinalInspection.create(headerData)
    // Auto-create NCR if inspection failed
    await this.maybeCreateNCRFromFinalInspection(insp)
    return this.findFinalInspectionById(insp.id)
  }

  async findFinalInspectionById(id) {
    const insp = await FinalInspection.findByPk(id, {
      include: [{ model: InspectionReading, as: 'readings', where: { inspectionType: 'Final' }, required: false }],
    })
    if (!insp) throw new NotFoundError('Final Inspection')
    return insp
  }

  async updateFinalInspection(id, data) {
    const { lines, ...headerData } = data
    const insp = await this.findFinalInspectionById(id)
    if (headerData.status === 'Completed' && insp.status !== 'Completed') {
      await this.assertFinalInspectionRouteCardGate({ ...insp.toJSON(), ...headerData })
    }
    await this.assertSerialsNotTestedInInprocess(headerData.qpRef || insp.qpRef, headerData.workOrderBatchNumber || insp.workOrderBatchNumber || null, lines)
    let derived = null
    if (lines && lines.length) {
      const plan = await QualityPlan.findByPk(lines[0].qualityPlanId)
      const planLines = plan ? await QualityPlanLine.findAll({ where: { qualityPlanId: plan.id } }) : []
      if (!plan) throw new ValidationError('Quality plan not found for the selected lines')
      if ((headerData.status ?? insp.status) === 'Completed') assertReadingsComplete(lines, planLines)
      const readings = await saveReadings(insp.inspectionNo, "Final", lines, { planId: plan.id, planLines })
      derived = derivedHeader(readings, "Final")
    } else if ((headerData.status ?? insp.status) === 'Completed') {
      await assertStoredReadingsComplete(insp.inspectionNo, 'Final', insp.qpRef)
    }
    if (derived) headerData.quantityInspected = derived.quantityInspected
    applyManualQty(headerData, derived)
    await insp.update(headerData)
    // Auto-create NCR if inspection failed
    await this.maybeCreateNCRFromFinalInspection(insp)
    return this.findFinalInspectionById(id)
  }

  async deleteFinalInspection(id) {
    const insp = await this.findFinalInspectionById(id)
    await InspectionReading.destroy({ where: { inspectionNo: insp.inspectionNo, inspectionType: 'Final' }, force: true })
    await insp.destroy()
    return { id }
  }

  /* ─────────── FAI REPORT (AS9102 Rev C — 3-step) ─────────── */

  async findAllFAIReports(query) {
    const { search, status, productNumber, page = 1, limit = 50 } = query
    const where = {}
    if (search) {
      where[Op.or] = [
        { faiNo: { [Op.iLike]: `%${search}%` } },
        { productNumber: { [Op.iLike]: `%${search}%` } },
        { serialNumber: { [Op.iLike]: `%${search}%` } },
      ]
    }
    if (status) where.status = status
    if (productNumber) where.productNumber = { [Op.iLike]: `%${productNumber}%` }
    const offset = (page - 1) * limit
    const { rows, count } = await FAIReport.findAndCountAll({ where, offset, limit: parseInt(limit), order: [['createdAt', 'DESC']] })
    return { data: rows, total: count, page: parseInt(page), limit: parseInt(limit) }
  }

  async nextFaiNo() {
    const year = new Date().getFullYear()
    const prefix = withPlantPrefix(`FAI-${year}-`)
    for (let attempt = 0; attempt < 10; attempt++) {
      const last = await FAIReport.findOne({ where: { faiNo: { [Op.like]: `${prefix}%` } }, order: [['faiNo', 'DESC']], paranoid: false })
      let seq = 1
      if (last) {
        const match = last.faiNo.match(/(\d+)$/)
        if (match) seq = parseInt(match[1], 10) + 1 + attempt
      } else {
        seq = 1 + attempt
      }
      const candidate = `${prefix}${String(seq).padStart(4, '0')}`
      const exists = await FAIReport.findOne({ where: { faiNo: candidate }, paranoid: false })
      if (!exists) return candidate
    }
    return `${prefix}${String(Date.now()).slice(-4)}`
  }

  async getBomIndexParts(productId) {
    if (!productId) return []
    try {
      const { BOM } = require('../models')
      const bomLines = await BOM.findAll({ where: { productPartId: productId, status: 'Active' } })
      return bomLines.map((b, i) => ({
        indexNo: i + 1,
        partNumber: b.componentPartNo || '',
        partName: b.componentPartName || '',
        serialNumber: '',
        fairIdentifier: '',
        comments: '',
      }))
    } catch { return [] }
  }

  async getTestedSerials(productNumber, serialNumber, batchNumber) {
    if (!productNumber) return []
    const plans = await QualityPlan.findAll({ where: { productPartNo: productNumber }, include: ['lines'] })
    if (!plans.length) return []
    const lineMap = new Map()
    plans.forEach((p) => (p.lines || []).forEach((l) => lineMap.set(l.id, l)))
    const where = {
      qualityPlanId: { [Op.in]: plans.map((p) => p.id) },
      inspectionType: 'Final',
      serialNumber: serialNumber ? serialNumber : { [Op.ne]: '' },
    }
    if (batchNumber) {
      const finals = await FinalInspection.findAll({ where: { workOrderBatchNumber: batchNumber }, attributes: ['inspectionNo'] })
      const inspectionNos = [...new Set(finals.map((r) => r.inspectionNo))]
      if (!inspectionNos.length) return []
      where.inspectionNo = { [Op.in]: inspectionNos }
    }
    const readings = await InspectionReading.findAll({
      where,
      order: [['serialNumber', 'ASC'], ['createdAt', 'ASC']],
    })
    const sortedLines = [...lineMap.values()].sort(
      (a, b) => balloonSortValue(a.balloonNo) - balloonSortValue(b.balloonNo) ||
        String(a.balloonNo || '').localeCompare(String(b.balloonNo || ''))
    )
    const lineRank = new Map(sortedLines.map((line, index) => [line.id, index]))
    readings.sort((a, b) =>
      String(a.serialNumber).localeCompare(String(b.serialNumber)) ||
      (lineRank.get(a.qualityPlanLineId) ?? Number.MAX_SAFE_INTEGER) - (lineRank.get(b.qualityPlanLineId) ?? Number.MAX_SAFE_INTEGER)
    )
    const bySerial = new Map()
    for (const r of readings) {
      if (!bySerial.has(r.serialNumber)) bySerial.set(r.serialNumber, { serialNumber: r.serialNumber, sources: [], readings: [] })
      const entry = bySerial.get(r.serialNumber)
      if (!entry.sources.includes(r.inspectionType)) entry.sources.push(r.inspectionType)
      const line = lineMap.get(r.qualityPlanLineId)
      entry.readings.push({
        balloonNo: line?.balloonNo || null,
        zone: line?.zone || null,
        dimnDesc: line?.dimnDesc || null,
        characteristic: line?.characteristic || null,
        basicDimn: line?.basicDimn || null,
        tolUpper: line?.tolUpper || null,
        tolLower: line?.tolLower || null,
        instrumentRequired: line?.instrumentRequired || null,
        actualValue: r.actualValue,
        result: r.result,
        inspectionType: r.inspectionType,
      })
    }
    return [...bySerial.values()]
  }

  async createFAIReport(data, meta) {
    const { indexParts, materialProcesses, characteristics, ...headerData } = data
    const dateFields = ['preparedByDate', 'reviewedByDate', 'customerApprovedDate']
    dateFields.forEach((f) => { if (headerData[f] === '' || headerData[f] === undefined) headerData[f] = null })
    const faiNo = await this.nextFaiNo()
    const report = await FAIReport.create({ ...headerData, faiNo })
    if (indexParts?.length) await FAIIndexPart.bulkCreate(indexParts.map((p) => ({ ...p, faiReportId: report.id })))
    if (materialProcesses?.length) await FAIMaterialProcess.bulkCreate(materialProcesses.map((m) => ({ ...m, faiReportId: report.id })))
    if (characteristics?.length) await FAILine.bulkCreate(characteristics.map((c) => ({ ...c, faiReportId: report.id })))
    try { const { emitEvent } = require('@aerospace/shared-utils'); await emitEvent('quality.fai.created', { reportId: report.id, faiNo: report.faiNo, productNumber: report.productNumber }) } catch {}
    return this.findFAIReportById(report.id)
  }

  async findFAIReportById(id) {
    const report = await FAIReport.findByPk(id, {
      include: [
        { model: FAIIndexPart, as: 'indexParts' },
        { model: FAIMaterialProcess, as: 'materialProcesses' },
        { model: FAILine, as: 'characteristics' },
      ],
    })
    if (!report) throw new NotFoundError('FAI Report')
    return report
  }

  async updateFAIReport(id, data) {
    const { indexParts, materialProcesses, characteristics, ...headerData } = data
    const dateFields = ['preparedByDate', 'reviewedByDate', 'customerApprovedDate']
    dateFields.forEach((f) => { if (headerData[f] === '') headerData[f] = null })
    const report = await FAIReport.findByPk(id)
    if (!report) throw new NotFoundError('FAI Report')
    const oldStatus = report.status
    await report.update(headerData)
    if (indexParts !== undefined) { await FAIIndexPart.destroy({ where: { faiReportId: id } }); if (indexParts.length) await FAIIndexPart.bulkCreate(indexParts.map((p) => ({ ...p, faiReportId: id }))) }
    if (materialProcesses !== undefined) { await FAIMaterialProcess.destroy({ where: { faiReportId: id } }); if (materialProcesses.length) await FAIMaterialProcess.bulkCreate(materialProcesses.map((m) => ({ ...m, faiReportId: id }))) }
    if (characteristics !== undefined) { await FAILine.destroy({ where: { faiReportId: id } }); if (characteristics.length) await FAILine.bulkCreate(characteristics.map((c) => ({ ...c, faiReportId: id }))) }
    const result = await this.findFAIReportById(id)
    if (headerData.status && headerData.status !== oldStatus) {
      try { const { emitEvent } = require('@aerospace/shared-utils'); await emitEvent('quality.fai.status_changed', { reportId: id, faiNo: result.faiNo, oldStatus, newStatus: headerData.status }) } catch {}
    }
    return result
  }

  async deleteFAIReport(id) {
    const report = await FAIReport.findByPk(id)
    if (!report) throw new NotFoundError('FAI Report')
    await FAIIndexPart.destroy({ where: { faiReportId: id } })
    await FAIMaterialProcess.destroy({ where: { faiReportId: id } })
    await FAILine.destroy({ where: { faiReportId: id } })
    await report.destroy()
    return { id }
  }

  /* ─────────── FAI EXPORT — EXCEL (3 sheets) ─────────── */

  async exportFAIReportExcel(id, res) {
    const report = await this.findFAIReportById(id)
    const docSeries = await resolveDocumentSeries('quality.fai_report')
    const ExcelJS = require('exceljs')
    const wb = new ExcelJS.Workbook()
    const navy = { argb: 'FF1B2A4A' }
    const gold = { argb: 'FFD4AF37' }
    const headerFont = { bold: true, color: { argb: 'FFFFFFFF' }, size: 11 }
    const headerFill = { type: 'pattern', pattern: 'solid', fgColor: navy }
    const labelFont = { bold: true, color: navy, size: 10 }
    const cellFont = { size: 10 }
    const borderStyle = { top: { style: 'thin', color: { argb: 'FFCCCCCC' } }, bottom: { style: 'thin', color: { argb: 'FFCCCCCC' } }, left: { style: 'thin', color: { argb: 'FFCCCCCC' } }, right: { style: 'thin', color: { argb: 'FFCCCCCC' } } }
    const goldFill = { type: 'pattern', pattern: 'solid', fgColor: gold }

    const styleHeader = (row) => { row.eachCell((cell) => { cell.font = headerFont; cell.fill = headerFill; cell.border = borderStyle; cell.alignment = { vertical: 'middle' } }) }
    const styleLabel = (cell) => { cell.font = labelFont; cell.border = borderStyle }
    const styleCell = (cell) => { cell.font = cellFont; cell.border = borderStyle }

    /* ═══ SHEET 1: Form 1 — Header & Part Information ═══ */
    const ws1 = wb.addWorksheet('Form 1 — Header & Parts')
    ws1.columns = [
      { header: 'Field', key: 'field', width: 30 },
      { header: 'Value', key: 'value', width: 50 },
    ]
    styleHeader(ws1.getRow(1))

    const addField = (ws, field, value) => {
      const row = ws.addRow({ field, value: value ?? '' })
      styleLabel(row.getCell(1))
      styleCell(row.getCell(2))
    }

    addField(ws1, 'FAI Report Number', report.faiNo)
    addField(ws1, 'Status', report.status?.replace(/_/g, ' '))
    addField(ws1, 'Product Number', report.productNumber)
    addField(ws1, 'Product Name', report.productName)
    addField(ws1, 'Serial Number', report.serialNumber)
    addField(ws1, 'Fair Identifier', report.fairIdentifier)
    addField(ws1, 'Product Revision', report.productRevision)
    addField(ws1, 'Drawing Number', report.drawingNumber)
    addField(ws1, 'Drawing Revision', report.drawingRev)
    addField(ws1, 'Cross Reference ECO', report.crossRefEco)
    addField(ws1, 'Manufacturing Organization', report.manufacturingOrg)
    addField(ws1, 'PO Number', report.poNumber)
    addField(ws1, 'Detail / Assy FAI', report.detailAssyFai)
    addField(ws1, 'Material Type', report.materialType)
    addField(ws1, 'Customer Name', report.customerName)
    addField(ws1, 'Reason for FAI', report.reasonForFai)
    addField(ws1, 'Program / Project', report.programProject)
    addField(ws1, 'Prepared By', report.preparedByName)
    addField(ws1, 'Prepared Date', report.preparedByDate)
    addField(ws1, 'Reviewed By', report.reviewedByName)
    addField(ws1, 'Reviewed Date', report.reviewedByDate)
    addField(ws1, 'Customer Approved By', report.customerApprovedName)
    addField(ws1, 'Customer Approved Date', report.customerApprovedDate)

    // Index Parts sub-table
    if (report.indexParts?.length) {
      const spacer = ws1.addRow({ field: '', value: '' })
      const sectionRow = ws1.addRow({ field: 'INDEX OF PART NUMBERS', value: '' })
      sectionRow.getCell(1).font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 10 }
      sectionRow.getCell(1).fill = goldFill
      sectionRow.getCell(2).fill = goldFill

      const idxHeader = ws1.addRow({ field: '#', value: 'Part Number | Part Name | Serial No | FAIR ID | Comments' })
      styleHeader(idxHeader)

      report.indexParts.forEach((ip) => {
        const row = ws1.addRow({
          field: String(ip.indexNo),
          value: `${ip.partNumber || ''} | ${ip.partName || ''} | ${ip.serialNumber || ''} | ${ip.fairIdentifier || ''} | ${ip.comments || ''}`,
        })
        styleCell(row.getCell(1))
        styleCell(row.getCell(2))
      })
    }

    /* ═══ SHEET 2: Form 2 — Material & Process Accountability ═══ */
    const ws2 = wb.addWorksheet('Form 2 — Material & Process')
    ws2.columns = [
      { header: 'Line', key: 'line', width: 8 },
      { header: 'Material/Process Name', key: 'name', width: 28 },
      { header: 'Spec Rev', key: 'spec', width: 18 },
      { header: 'Supplier Name', key: 'supplier', width: 25 },
      { header: 'Supplier Code', key: 'code', width: 15 },
      { header: 'CoC No', key: 'coc', width: 18 },
      { header: 'Functional Test Req', key: 'test', width: 18 },
    ]
    styleHeader(ws2.getRow(1))

    if (report.materialProcesses?.length) {
      report.materialProcesses.forEach((mp) => {
        const row = ws2.addRow({
          line: mp.lineNo,
          name: mp.materialProcessName,
          spec: mp.specRevNumber,
          supplier: mp.supplierName,
          code: mp.supplierCode,
          coc: mp.certOfConformanceNo,
          test: mp.functionalTestReq ? 'Yes' : 'No',
        })
        row.eachCell(styleCell)
      })
    } else {
      ws2.addRow({ line: '', name: 'No material/process records', spec: '', supplier: '', code: '', coc: '', test: '' })
    }

    /* ═══ SHEET 3: Form 3 — Characteristic Accountability ═══ */
    const ws3 = wb.addWorksheet('Form 3 — Characteristics')
    const { groups: faiGroups, serials: faiSerials } = groupFaiCharacteristics(report.characteristics)
    ws3.columns = [
      { header: 'Char No', key: 'charNo', width: 8 },
      { header: 'Reference Location', key: 'location', width: 28 },
      { header: 'Designator', key: 'designator', width: 14 },
      { header: 'Engineering Requirement', key: 'requirement', width: 30 },
      { header: 'Lower Tol', key: 'lower', width: 12 },
      { header: 'Upper Tol', key: 'upper', width: 12 },
      ...faiSerials.flatMap((serial, index) => [
        { header: `Actual Data (${serial || '—'})`, key: `actual${index}`, width: 16 },
        { header: `Result (${serial || '—'})`, key: `result${index}`, width: 10 },
      ]),
      { header: 'Inspection Method', key: 'method', width: 22 },
    ]
    styleHeader(ws3.getRow(1))

    if (faiGroups.length) {
      faiGroups.forEach((group, index) => {
        const values = {
          charNo: index + 1,
          location: group.referenceLocation,
          designator: group.characteristicDesignator,
          requirement: group.engineeringRequirement,
          lower: group.lowerTol,
          upper: group.upperTol,
          method: group.inspectionMethod,
        }
        faiSerials.forEach((serial, serialIndex) => {
          const row = group.rows.find((item) => (item.serialNumber || '') === serial)
          values[`actual${serialIndex}`] = row?.actualData
          values[`result${serialIndex}`] = row?.result
        })
        const row = ws3.addRow(values)
        row.eachCell(styleCell)
      })
    } else {
      ws3.addRow({ charNo: '', location: 'No characteristics recorded', designator: '', requirement: '', lower: '', upper: '', method: '' })
    }

    if (docSeries) ws3.addRow({ charNo: '', location: `Doc No: ${docSeries}` })
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
    res.setHeader('Content-Disposition', `attachment; filename=FAI-Report-${report.faiNo}.xlsx`)
    await wb.xlsx.write(res)
    res.end()
  }

  /* ─────────── FAI EXPORT — PDF ─────────── */

  async exportFAIReportPdf(id, res) {
    const report = await this.findFAIReportById(id)
    const docSeries = await resolveDocumentSeries('quality.fai_report')
    const PDFDocument = require('pdfkit')
    const doc = new PDFDocument({ margin: 40, size: 'A4', bufferPages: true })

    res.setHeader('Content-Type', 'application/pdf')
    res.setHeader('Content-Disposition', `attachment; filename=FAI-Report-${report.faiNo}.pdf`)
    doc.pipe(res)

    const W = doc.page.width - 80
    const L = 40
    const navy = '#1B2A4A'
    const gold = '#D4AF37'
    const gray = '#666666'
    const lightGray = '#F5F5F5'
    const border = '#B0B0B0'
    const BOTTOM = doc.page.height - 58

    const sectionHeader = (title) => {
      const h = 18
      if (doc.y + 6 + h + 40 > BOTTOM) doc.addPage()
      let y = doc.y
      if (y > 45) y += 6
      doc.rect(L, y, W, h).fill(navy)
      doc.fontSize(9).font('Helvetica-Bold').fillColor('#FFFFFF').text(title, L + 8, y + 4.5, { width: W - 16, lineBreak: false })
      doc.fillColor('#000000')
      doc.y = y + h + 3
    }

    const str = (v) => (v === null || v === undefined || v === '' ? '-' : String(v))

    const lead = (rowH, gap) => {
      if (doc.y + gap + rowH > BOTTOM) doc.addPage()
      const y = doc.y
      return y > 45 ? y + gap : y
    }

    const fieldRow = (label, value, opts = {}) => {
      const labelW = opts.labelW || 130
      const valueW = W - labelW
      const padX = 5
      const padY = 4
      doc.fontSize(8).font('Helvetica-Bold')
      const labelH = doc.heightOfString(label, { width: labelW - padX * 2 })
      doc.font('Helvetica')
      const valueH = doc.heightOfString(str(value), { width: valueW - padX * 2, lineGap: 1 })
      const rowH = Math.max(labelH, valueH) + padY * 2
      const y = lead(rowH, 4)
      doc.rect(L, y, labelW, rowH).fill('#F7F7F7')
      doc.rect(L, y, W, rowH).strokeColor(border).lineWidth(0.6).stroke()
      doc.moveTo(L + labelW, y).lineTo(L + labelW, y + rowH).strokeColor(border).lineWidth(0.6).stroke()
      doc.fontSize(8).font('Helvetica-Bold').fillColor(gray).text(label, L + padX, y + padY, { width: labelW - padX * 2 })
      doc.font('Helvetica').fillColor('#222222').text(str(value), L + labelW + padX, y + padY, { width: valueW - padX * 2, lineGap: 1 })
      doc.fillColor('#000000')
      doc.y = y + rowH
    }

    const keyValueRow = (pairs) => {
      const colW = W / pairs.length
      const padX = 5
      doc.fontSize(7).font('Helvetica-Bold')
      const labelHs = pairs.map((p) => doc.heightOfString(p.label, { width: colW - padX * 2 }))
      doc.fontSize(8).font('Helvetica')
      const valueHs = pairs.map((p) => doc.heightOfString(str(p.value), { width: colW - padX * 2, lineGap: 1 }))
      const maxLabelH = Math.max(...labelHs)
      const maxValueH = Math.max(...valueHs)
      const labelZone = maxLabelH + 9
      const rowH = labelZone + 3 + maxValueH + 4
      const y = lead(rowH, 4)
      doc.rect(L, y, W, labelZone).fill('#F7F7F7')
      doc.moveTo(L, y + labelZone).lineTo(L + W, y + labelZone).strokeColor(border).lineWidth(0.6).stroke()
      pairs.forEach((p, i) => {
        if (i === 0) return
        const x = L + i * colW
        doc.moveTo(x, y).lineTo(x, y + rowH).strokeColor(border).lineWidth(0.6).stroke()
      })
      doc.rect(L, y, W, rowH).strokeColor(border).lineWidth(0.6).stroke()
      pairs.forEach((p, i) => {
        const x = L + i * colW
        doc.fontSize(7).font('Helvetica-Bold').fillColor(gray).text(p.label, x + padX, y + 3, { width: colW - padX * 2, lineBreak: false })
        doc.fontSize(8).font('Helvetica').fillColor('#222222').text(str(p.value), x + padX, y + labelZone + 3, { width: colW - padX * 2, lineGap: 1 })
      })
      doc.fillColor('#000000')
      doc.y = y + rowH
    }

    const tableRow = (cols, isHeader = false) => {
      const colW = W / cols.length
      const padX = 4
      const padY = 3
      doc.fontSize(7).font(isHeader ? 'Helvetica-Bold' : 'Helvetica')
      const cellHs = cols.map((c) => doc.heightOfString(str(c), { width: colW - padX * 2, lineGap: 1 }))
      const rowH = Math.max(...cellHs) + padY * 2
      if (doc.y + (isHeader ? rowH + 20 : rowH) > BOTTOM) doc.addPage()
      const y = doc.y
      if (isHeader) doc.rect(L, y, W, rowH).fill(lightGray)
      cols.forEach((c, i) => {
        const x = L + i * colW
        if (i > 0) doc.moveTo(x, y).lineTo(x, y + rowH).strokeColor(border).lineWidth(0.5).stroke()
        doc.fontSize(7).font(isHeader ? 'Helvetica-Bold' : 'Helvetica').fillColor(isHeader ? '#555555' : '#333333')
          .text(str(c), x + padX, y + padY, { width: colW - padX * 2, lineGap: 1 })
      })
      doc.rect(L, y, W, rowH).strokeColor(border).lineWidth(0.5).stroke()
      doc.y = y + rowH
    }

    /* ═══ PAGE 1 — HEADER & FORM 1 ═══ */
    doc.rect(L, 40, W, 36).fill(navy)
    doc.fontSize(14).font('Helvetica-Bold').fillColor('#FFFFFF').text('FIRST ARTICLE INSPECTION REPORT', L + 12, 48, { width: W - 24 })
    doc.fontSize(8).font('Helvetica').fillColor('#FFFFFF').text(report.faiNo, L + 12, 64, { width: W - 24, align: 'right' })
    doc.fillColor('#000000')
    doc.y = 84
    doc.rect(L, 82, W, 16).fill('#FAFAFA')
    doc.rect(L, 82, W, 16).strokeColor(border).lineWidth(0.6).stroke()
    doc.fontSize(8).font('Helvetica').fillColor(gray)
    doc.text(`Status: ${report.status?.replace(/_/g, ' ').toUpperCase() || '-'}`, L, 86, { continued: true })
    doc.text(`  |  Product: ${report.productNumber || '-'}  |  Customer: ${report.customerName || '-'}`, { continued: false })
    doc.fillColor('#000000')
    doc.y = 98
    doc.moveTo(L, doc.y).lineTo(L + W, doc.y).strokeColor(gold).lineWidth(1.5).stroke()
    doc.moveDown(0.4)

    sectionHeader('HEADER — Part Information')
    keyValueRow([
      { label: 'Product Number', value: report.productNumber },
      { label: 'Product Name', value: report.productName },
      { label: 'Serial Number', value: report.serialNumber },
    ])
    keyValueRow([
      { label: 'Drawing Number', value: report.drawingNumber },
      { label: 'Drawing Rev', value: report.drawingRev },
      { label: 'Product Revision', value: report.productRevision },
    ])
    keyValueRow([
      { label: 'Fair Identifier', value: report.fairIdentifier },
      { label: 'PO Number', value: report.poNumber },
      { label: 'Material Type', value: report.materialType },
    ])
    keyValueRow([
      { label: 'Manufacturing Org', value: report.manufacturingOrg },
      { label: 'Cross Ref ECO', value: report.crossRefEco },
      { label: 'Detail/Assy FAI', value: report.detailAssyFai },
    ])
    fieldRow('Reason for FAI', report.reasonForFai, { labelW: 110 })
    fieldRow('Program / Project', report.programProject, { labelW: 110 })
    doc.moveDown(0.3)

    keyValueRow([
      { label: 'Prepared By', value: report.preparedByName },
      { label: 'Prepared Date', value: report.preparedByDate },
    ])
    keyValueRow([
      { label: 'Reviewed By', value: report.reviewedByName },
      { label: 'Reviewed Date', value: report.reviewedByDate },
    ])
    keyValueRow([
      { label: 'Customer Approved By', value: report.customerApprovedName },
      { label: 'Customer Approved Date', value: report.customerApprovedDate },
    ])
    doc.moveDown(0.5)

    /* Index of Parts */
    sectionHeader('INDEX OF PART NUMBERS')
    if (report.indexParts?.length) {
      tableRow(['#', 'Part Number', 'Part Name', 'Serial No', 'FAIR ID', 'Comments'], true)
      report.indexParts.forEach((ip) => tableRow([
        String(ip.indexNo), ip.partNumber || '-', ip.partName || '-', ip.serialNumber || '-', ip.fairIdentifier || '-', (ip.comments || '-').substring(0, 40),
      ]))
    } else {
      doc.fontSize(8).font('Helvetica-Oblique').fillColor(gray).text('No index parts added.', L, doc.y).fillColor('#000')
      doc.moveDown(0.3)
    }
    doc.moveDown(0.5)

    /* ═══ PAGE 2 — FORM 2: Material & Process ═══ */
    doc.addPage()
    doc.rect(L, 40, W, 24).fill(navy)
    doc.fontSize(10).font('Helvetica-Bold').fillColor('#FFFFFF').text('FORM 2 — Material & Process Accountability', L + 8, 46, { width: W - 16 })
    doc.fillColor('#000000')
    doc.y = 70

    if (report.materialProcesses?.length) {
      tableRow(['Line', 'Material/Process', 'Spec Rev', 'Supplier', 'Code', 'CoC No', 'Func Test'], true)
      report.materialProcesses.forEach((mp) => tableRow([
        String(mp.lineNo), mp.materialProcessName || '-', mp.specRevNumber || '-', mp.supplierName || '-', mp.supplierCode || '-', mp.certOfConformanceNo || '-', mp.functionalTestReq ? 'Yes' : 'No',
      ]))
    } else {
      doc.fontSize(8).font('Helvetica-Oblique').fillColor(gray).text('No material/process records.', L, doc.y).fillColor('#000')
      doc.moveDown(0.3)
    }
    doc.moveDown(0.5)

    /* ═══ PAGE 3 — FORM 3: Characteristics ═══ */
    doc.addPage()
    doc.rect(L, 40, W, 24).fill(navy)
    doc.fontSize(10).font('Helvetica-Bold').fillColor('#FFFFFF').text('FORM 3 — Characteristic Accountability', L + 8, 46, { width: W - 16 })
    doc.fillColor('#000000')
    doc.y = 70

    const { groups: pdfFaiGroups, serials: pdfFaiSerials } = groupFaiCharacteristics(report.characteristics)
    if (pdfFaiGroups.length) {
      tableRow([
        'Char No', 'Reference / Location', 'Designator', 'Engineering Req', 'Lower Tol', 'Upper Tol',
        ...pdfFaiSerials.flatMap((serial) => [
          `Actual Data (${serial || '—'})`,
          `Result (${serial || '—'})`,
        ]),
        'Method',
      ], true)
      pdfFaiGroups.forEach((group, index) => {
        const serialCells = pdfFaiSerials.flatMap((serial) => {
          const row = group.rows.find((item) => (item.serialNumber || '') === serial)
          return [row?.actualData || '-', row?.result || '-']
        })
        tableRow([
          String(index + 1),
          (group.referenceLocation || '-').substring(0, 25),
          group.characteristicDesignator || '-',
          (group.engineeringRequirement || '-').substring(0, 25),
          group.lowerTol || '-',
          group.upperTol || '-',
          ...serialCells,
          (group.inspectionMethod || '-').substring(0, 20),
        ])
      })
    } else {
      doc.fontSize(8).font('Helvetica-Oblique').fillColor(gray).text('No characteristics recorded.', L, doc.y).fillColor('#000')
      doc.moveDown(0.3)
    }

    /* ── FOOTER ── */
    const totalPages = doc.bufferedPageRange().count
    for (let i = 0; i < totalPages; i++) {
      doc.switchToPage(i)
      doc.moveTo(L, doc.page.height - 38).lineTo(L + W, doc.page.height - 38).strokeColor(gold).lineWidth(0.5).stroke()
      doc.fontSize(7).font('Helvetica').fillColor(gray)
      if (docSeries) doc.text(`Doc No: ${docSeries}`, L, doc.page.height - 63, { width: W, align: 'center', lineBreak: false })
      doc.text(`FAI-Report ${report.faiNo}  |  Page ${i + 1} of ${totalPages}`, L, doc.page.height - 52, { width: W, align: 'center', lineBreak: false })
      doc.fillColor('#000000')
    }

    doc.end()
  }

  /* ─────────── DIMENSION REPORT (header + lines) ─────────── */

  async findAllDimensionReports(query) {
    const { search, partNumber, overallResult, page = 1, limit = 50 } = query
    const where = {}
    if (search) {
      where[Op.or] = [
        { reportNo: { [Op.iLike]: `%${search}%` } },
        { partNumber: { [Op.iLike]: `%${search}%` } },
        { linkedInspectionNo: { [Op.iLike]: `%${search}%` } },
      ]
    }
    if (partNumber) where.partNumber = { [Op.iLike]: `%${partNumber}%` }
    if (overallResult) where.overallResult = overallResult
    const offset = (page - 1) * limit
    const { rows, count } = await DimensionReport.findAndCountAll({ where, offset, limit: parseInt(limit), order: [['createdAt', 'DESC']] })
    return { data: rows, total: count, page: parseInt(page), limit: parseInt(limit) }
  }

  async createDimensionReport(data) {
    const { lines, ...headerData } = data
    const report = await DimensionReport.create(headerData)
    if (lines && lines.length) {
      await DimensionLine.bulkCreate(lines.map(l => ({ ...l, dimensionReportId: report.id })))
    }
    return this.findDimensionReportById(report.id)
  }

  async findDimensionReportById(id) {
    const report = await DimensionReport.findByPk(id)
    if (!report) throw new NotFoundError('Dimension Report')
    const lines = await DimensionLine.findAll({ where: { dimensionReportId: id } })
    return { ...report.toJSON(), lines }
  }

  async updateDimensionReport(id, data) {
    const { lines, ...headerData } = data
    const report = await DimensionReport.findByPk(id)
    if (!report) throw new NotFoundError('Dimension Report')
    await report.update(headerData)
    if (lines) {
      await DimensionLine.destroy({ where: { dimensionReportId: id } })
      await DimensionLine.bulkCreate(lines.map(l => ({ ...l, dimensionReportId: id })))
    }
    return this.findDimensionReportById(id)
  }

  async deleteDimensionReport(id) {
    const report = await DimensionReport.findByPk(id)
    if (!report) throw new NotFoundError('Dimension Report')
    await DimensionLine.destroy({ where: { dimensionReportId: id } })
    await report.destroy()
    return { id }
  }

  /* ─────────── INSTRUMENT ─────────── */

  async findAllInstruments(query) {
    const { search, page = 1, limit = 50 } = query
    if (!search && page === 1 && limit === 50) {
      try {
        const cached = await instrumentsCache.get()
        if (cached) return { ...cached, page: 1, limit: 50 }
      } catch { /* cache miss fallback */ }
    }
    const where = {}
    if (search) {
      where[Op.or] = [
        { instrumentId: { [Op.iLike]: `%${search}%` } },
        { instrumentName: { [Op.iLike]: `%${search}%` } },
        { makeModel: { [Op.iLike]: `%${search}%` } },
      ]
    }
    const offset = (page - 1) * limit
    const { rows, count } = await Instrument.findAndCountAll({ where, offset, limit: parseInt(limit), order: [['createdAt', 'DESC']] })
    return { data: rows, total: count, page: parseInt(page), limit: parseInt(limit) }
  }

  async createInstrument(data) {
    const inst = await Instrument.create(data)
    await CalibrationPlan.create({
      calibrationId: `CAL-${data.instrumentId}`,
      instrumentId: inst.id,
      instrumentName: `${data.instrumentId} - ${data.instrumentName}`,
      agency: null,
      frequency: data.calibrationFrequency || 'Yearly',
      lastCalibrationDate: null,
      nextDueDate: null,
      certNo: null,
      status: 'Calibrated',
      remarks: data.remarks || null,
    })
    await invalidateQualityCaches()
    return inst
  }

  async findInstrumentById(id) {
    const inst = await Instrument.findByPk(id)
    if (!inst) throw new NotFoundError('Instrument')
    return inst
  }

  async updateInstrument(id, data) {
    const inst = await this.findInstrumentById(id)
    await inst.update(data)
    const frequency = data.calibrationFrequency || inst.calibrationFrequency || 'Yearly'
    const plan = await CalibrationPlan.findOne({ where: { instrumentId: inst.id } })
    if (plan) {
      const update = {
        instrumentName: `${inst.instrumentId} - ${inst.instrumentName}`,
        frequency,
      }
      if (plan.lastCalibrationDate) {
        const months = this.monthsFromFrequency(frequency)
        update.nextDueDate = this.addMonths(plan.lastCalibrationDate, months)
      }
      await plan.update(update)
      if (update.nextDueDate && update.nextDueDate < new Date().toISOString().slice(0, 10)) {
        try { const { emitEvent } = require('@aerospace/shared-utils'); await emitEvent('calibration.due', { instrumentId: inst.id, instrumentName: inst.instrumentName, nextDueDate: update.nextDueDate }) } catch {}
      }
    }
    await invalidateQualityCaches()
    return inst
  }

  async deleteInstrument(id) {
    const inst = await this.findInstrumentById(id)
    await CalibrationHistory.destroy({ where: { instrumentId: inst.id } })
    await CalibrationPlan.destroy({ where: { instrumentId: inst.id } })
    await inst.destroy()
    await invalidateQualityCaches()
    return { id }
  }

  /* ─────────── CALIBRATION HISTORY ─────────── */

  monthsFromFrequency(frequency) {
    const t = (frequency || '').trim().toLowerCase()
    const m = t.match(/(\d+)\s*(month|year|week|day)s?/)
    if (!m) {
      if (t === 'monthly') return 1
      if (t === 'quarterly') return 3
      if (t === 'half-yearly') return 6
      if (t === 'yearly') return 12
      return 0
    }
    const n = parseInt(m[1])
    if (m[2] === 'year') return n * 12
    if (m[2] === 'month') return n
    if (m[2] === 'week') return Math.max(1, Math.round((n * 7) / 30))
    return Math.max(1, Math.round(n / 30))
  }

  addMonths(dateStr, months) {
    const d = new Date(`${dateStr}T00:00:00`)
    if (isNaN(d.getTime()) || !months) return null
    d.setMonth(d.getMonth() + months)
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
  }

  addDays(dateStr, days) {
    const d = new Date(`${dateStr}T00:00:00`)
    if (isNaN(d.getTime())) return null
    d.setDate(d.getDate() + days)
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
  }

  async findCalibrationHistoryByInstrument(instrumentId) {
    return CalibrationHistory.findAll({
      where: { instrumentId },
      order: [['calibrationDate', 'DESC']],
    })
  }

  async createCalibrationHistory(instrumentId, data, meta = {}) {
    const plan = await CalibrationPlan.findOne({ where: { instrumentId } })
    if (!plan) throw new NotFoundError('Calibration Plan for instrument')
    if (plan.nextDueDate) {
      const earliest = this.addDays(plan.nextDueDate, -7)
      if (data.calibrationDate < earliest) {
        throw new ValidationError(
          `Previous calibration is still valid — next due on ${plan.nextDueDate}. New calibration can only be recorded from ${earliest} (7 days before due).`
        )
      }
    }
    const months = this.monthsFromFrequency(plan.frequency)
    const nextDueDate = this.addMonths(data.calibrationDate, months)
    const enteredBy = await this.resolveEnteredBy(meta)
    const record = await CalibrationHistory.create({
      instrumentId, calibrationDate: data.calibrationDate,
      certNo: data.certNo || null, remarks: data.remarks || null, enteredBy, nextDueDate,
      certificateUrl: data.certificateUrl || null,
      certificateFileName: data.certificateFileName || null,
    })
    await plan.update({
      lastCalibrationDate: data.calibrationDate,
      certNo: data.certNo || null,
      remarks: data.remarks || null,
      certificateUrl: data.certificateUrl || null,
      certificateFileName: data.certificateFileName || null,
      lastCalibratedBy: enteredBy,
      nextDueDate,
    })
    await invalidateQualityCaches()
    return record
  }

  async resolveEnteredBy(meta = {}) {
    try {
      if (meta.userId) {
        const { callInternalApi } = require('@aerospace/shared-utils')
        const res = await callInternalApi(`${process.env.AUTH_SERVICE_URL || 'http://localhost:4001'}/internal/users/${meta.userId}`)
        const u = res?.data
        if (u?.name) {
          const parts = [u.name, [u.department, u.role].filter(Boolean).join(' / ')].filter(Boolean)
          return parts.join(' — ')
        }
      }
    } catch (e) {
      // fall through to email
    }
    return meta.email || meta.userId || null
  }

  /* ─────────── CALIBRATION PLAN ─────────── */

  async findAllCalibrationPlans(query) {
    const { search, instrumentName, status, page = 1, limit = 50 } = query
    if (!search && !instrumentName && !status && page === 1 && limit === 50) {
      try {
        const cached = await calibrationPlansCache.get()
        if (cached) return { ...cached, page: 1, limit: 50 }
      } catch { /* cache miss fallback */ }
    }
    const where = {}
    if (search) {
      where[Op.or] = [
        { calibrationId: { [Op.iLike]: `%${search}%` } },
        { instrumentName: { [Op.iLike]: `%${search}%` } },
        { certNo: { [Op.iLike]: `%${search}%` } },
      ]
    }
    if (instrumentName) where.instrumentName = { [Op.iLike]: `%${instrumentName}%` }
    if (status) where.status = status
    const offset = (page - 1) * limit
    const { rows, count } = await CalibrationPlan.findAndCountAll({ where, offset, limit: parseInt(limit), order: [['createdAt', 'DESC']] })
    return { data: rows, total: count, page: parseInt(page), limit: parseInt(limit) }
  }

  async createCalibrationPlan(data) {
    const plan = await CalibrationPlan.create(data)
    await invalidateQualityCaches()
    return plan
  }

  async findCalibrationPlanById(id) {
    const plan = await CalibrationPlan.findByPk(id)
    if (!plan) throw new NotFoundError('Calibration Plan')
    return plan
  }

  async updateCalibrationPlan(id, data) {
    const plan = await this.findCalibrationPlanById(id)
    await plan.update(data)
    await invalidateQualityCaches()
    return plan
  }

  async deleteCalibrationPlan(id) {
    const plan = await this.findCalibrationPlanById(id)
    await plan.destroy()
    await invalidateQualityCaches()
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

    const byStatus = (rows) => rows.map((r) => ({ status: r.status, count: Number(r.count) }))

    const [qpCount, faiTotal, faiStatus, faiMonth, incomingTotal, inprocessTotal, finalTotal, dimTotal, instTotal, calCount, calOverdue, ncrTotal, ncrByStatus, ncrBySeverity, ncrBySource, complaintTotal, complaintByStatus, complaintBySeverity, eightDTotal, eightDByStatus] = await Promise.all([
      QualityPlan.count({ where: dateWhere }),
      FAIReport.count({ where: dateWhere }),
      FAIReport.findAll({ attributes: ['status', [sequelize.fn('COUNT', sequelize.col('id')), 'count']], where: dateWhere, group: ['status'], raw: true }).then((rows) => rows.map((r) => ({ status: r.status, count: Number(r.count) }))),
      FAIReport.findAll({ attributes: monthGroup('created_at'), where: dateWhere, group: [sequelize.fn('date_trunc', 'month', sequelize.col('created_at'))], raw: true }),
      IncomingInspection.count({ where: dateWhere }),
      InprocessInspection.count({ where: dateWhere }),
      FinalInspection.count({ where: dateWhere }),
      DimensionReport.count({ where: dateWhere }),
      Instrument.count({ where: dateWhere }),
      CalibrationPlan.count({ where: dateWhere }),
      CalibrationPlan.count({ where: { ...dateWhere, nextDueDate: { [Op.lt]: new Date().toISOString().slice(0, 10) } } }),
      NonConformanceReport.count({ where: dateWhere }),
      NonConformanceReport.findAll({ attributes: ['status', [sequelize.fn('COUNT', sequelize.col('id')), 'count']], where: dateWhere, group: ['status'], raw: true }).then(byStatus),
      NonConformanceReport.findAll({ attributes: ['severity', [sequelize.fn('COUNT', sequelize.col('id')), 'count']], where: dateWhere, group: ['severity'], raw: true }).then(byStatus),
      NonConformanceReport.findAll({ attributes: ['source', [sequelize.fn('COUNT', sequelize.col('id')), 'count']], where: dateWhere, group: ['source'], raw: true }).then(byStatus),
      CustomerComplaint.count({ where: dateWhere }),
      CustomerComplaint.findAll({ attributes: ['status', [sequelize.fn('COUNT', sequelize.col('id')), 'count']], where: dateWhere, group: ['status'], raw: true }).then(byStatus),
      CustomerComplaint.findAll({ attributes: ['severity', [sequelize.fn('COUNT', sequelize.col('id')), 'count']], where: dateWhere, group: ['severity'], raw: true }).then(byStatus),
      EightDReport.count({ where: dateWhere }),
      EightDReport.findAll({ attributes: ['status', [sequelize.fn('COUNT', sequelize.col('id')), 'count']], where: dateWhere, group: ['status'], raw: true }).then(byStatus),
    ])

    return {
      qualityPlans: { total: qpCount },
      faiReports: { total: faiTotal, byStatus: faiStatus, byMonth: faiMonth },
      inspections: { incoming: incomingTotal, inprocess: inprocessTotal, final: finalTotal },
      dimensionReports: { total: dimTotal },
      instruments: { total: instTotal },
      calibrationPlans: { total: calCount, overdue: calOverdue },
      nonConformanceReports: { total: ncrTotal, byStatus: ncrByStatus, bySeverity: ncrBySeverity, bySource: ncrBySource },
      customerComplaints: { total: complaintTotal, byStatus: complaintByStatus, bySeverity: complaintBySeverity },
      eightDReports: { total: eightDTotal, byStatus: eightDByStatus },
    }
  }

  /* ─────────── NON-CONFORMANCE REPORT ─────────── */

  async findAllNonConformanceReports(query) {
    const { search, source, status, severity, page = 1, limit = 50 } = query
    const where = {}
    if (search) {
      where[Op.or] = [
        { ncNumber: { [Op.iLike]: `%${search}%` } },
        { partNumber: { [Op.iLike]: `%${search}%` } },
        { description: { [Op.iLike]: `%${search}%` } },
      ]
    }
    if (source) where.source = source
    if (status) where.status = status
    if (severity) where.severity = severity
    const offset = (page - 1) * limit
    const { rows, count } = await NonConformanceReport.findAndCountAll({ 
      where, offset, limit: parseInt(limit), order: [['createdAt', 'DESC']],
      include: [{ model: CAPARecord, as: 'capaRecords', required: false }]
    })
    await decryptAssociations(rows)
    return { data: rows, total: count, page: parseInt(page), limit: parseInt(limit) }
  }

  async nextNCRNumber() {
    const today = new Date().toISOString().slice(0, 10).replace(/-/g, '')
    const prefix = withPlantPrefix(`NCR-${today}-`)
    const last = await NonConformanceReport.findOne({ where: { ncNumber: { [Op.like]: `${prefix}%` } }, order: [['ncNumber', 'DESC']] })
    let seq = 1
    if (last) {
      const match = last.ncNumber.match(/(\d+)$/)
      if (match) seq = parseInt(match[1], 10) + 1
    }
    return `${prefix}${String(seq).padStart(3, '0')}`
  }

  async createNonConformanceReport(data, meta) {
    const { ncNumber, preventiveActions, ...rest } = data
    const finalNcNumber = ncNumber || await this.nextNCRNumber()
    const ncr = await NonConformanceReport.create({ ...rest, ncNumber: finalNcNumber, raisedDate: rest.raisedDate || new Date().toISOString().slice(0, 10) })

    if (Array.isArray(preventiveActions) && preventiveActions.length > 0) {
      await PreventiveAction.bulkCreate(preventiveActions.map((pa) => ({ ...pa, ncrId: ncr.id })))
    }

    // Emit Kafka event for NCR creation
    try {
      const { emitEvent } = require('@aerospace/shared-utils')
      await emitEvent('quality.ncr.created', {
        ncrId: ncr.id,
        ncNumber: ncr.ncNumber,
        source: ncr.source,
        partNumber: ncr.partNumber,
        severity: ncr.severity,
        raisedBy: meta?.email || meta?.userId || 'system'
      })
    } catch (e) {
      console.warn('Kafka emit failed:', e.message)
    }

    return this.findNonConformanceReportById(ncr.id)
  }

  async findNonConformanceReportById(id) {
    const ncr = await NonConformanceReport.findByPk(id, {
      include: [
        { model: CAPARecord, as: 'capaRecords', required: false },
        { model: PreventiveAction, as: 'preventiveActions', required: false },
      ]
    })
    if (!ncr) throw new NotFoundError('NonConformanceReport')
    await decryptAssociations(ncr)
    return ncr
  }

  async updateNonConformanceReport(id, data) {
    const ncr = await this.findNonConformanceReportById(id)
    const oldStatus = ncr.status
    await ncr.update(data)
    const result = await this.findNonConformanceReportById(id)
    if (data.status && data.status !== oldStatus) {
      try { const { emitEvent } = require('@aerospace/shared-utils'); await emitEvent('quality.ncr.status_changed', { ncrId: id, ncNumber: ncr.ncNumber, oldStatus, newStatus: data.status }) } catch {}
    }
    return result
  }

  async deleteNonConformanceReport(id) {
    const ncr = await this.findNonConformanceReportById(id)
    await ncr.destroy()
    return { id }
  }

  async addCAPARecord(ncrId, data) {
    const ncr = await this.findNonConformanceReportById(ncrId)
    const capa = await CAPARecord.create({ ...data, ncrId })
    // Auto-update NCR status if needed
    if (ncr.status === 'open' || ncr.status === 'disposition_pending') {
      await ncr.update({ status: 'capa_pending' })
    }
    return this.findNonConformanceReportById(ncrId)
  }

  async updateCAPARecord(ncrId, capaId, data) {
    const capa = await CAPARecord.findOne({ where: { id: capaId, ncrId } })
    if (!capa) throw new NotFoundError('CAPARecord')
    await capa.update(data)
    // Check if all CAPA records are closed to auto-close NCR
    const allCaps = await CAPARecord.findAll({ where: { ncrId } })
    const allClosed = allCaps.every(c => c.status === 'closed')
    if (allClosed) {
      await NonConformanceReport.update({ status: 'closed', closedBy: data.verifiedBy, closedDate: new Date() }, { where: { id: ncrId } })
    }
    return this.findNonConformanceReportById(ncrId)
  }

  /* ─────────── PREVENTIVE ACTIONS ─────────── */

  async addPreventiveAction(parentType, parentId, data) {
    const foreignKey = parentType === 'ncr' ? 'ncrId' : 'complaintId'
    const parentModel = parentType === 'ncr' ? NonConformanceReport : CustomerComplaint
    const parent = await parentModel.findByPk(parentId)
    if (!parent) throw new NotFoundError(parentType === 'ncr' ? 'NonConformanceReport' : 'CustomerComplaint')
    const action = await PreventiveAction.create({ ...data, [foreignKey]: parentId })
    if (parentType === 'ncr') {
      return this.findNonConformanceReportById(parentId)
    }
    return this.findCustomerComplaintById(parentId)
  }

  async updatePreventiveAction(parentType, parentId, actionId, data) {
    const foreignKey = parentType === 'ncr' ? 'ncrId' : 'complaintId'
    const action = await PreventiveAction.findOne({ where: { id: actionId, [foreignKey]: parentId } })
    if (!action) throw new NotFoundError('PreventiveAction')
    if (data.remarks && data.remarks.trim() && !data.status) {
      data.status = 'done'
      data.doneDate = new Date().toISOString().slice(0, 10)
    }
    await action.update(data)
    if (parentType === 'ncr') {
      return this.findNonConformanceReportById(parentId)
    }
    return this.findCustomerComplaintById(parentId)
  }

  async deletePreventiveAction(parentType, parentId, actionId) {
    const foreignKey = parentType === 'ncr' ? 'ncrId' : 'complaintId'
    const action = await PreventiveAction.findOne({ where: { id: actionId, [foreignKey]: parentId } })
    if (!action) throw new NotFoundError('PreventiveAction')
    await action.destroy()
    if (parentType === 'ncr') {
      return this.findNonConformanceReportById(parentId)
    }
    return this.findCustomerComplaintById(parentId)
  }

  /* ─────────── CUSTOMER COMPLAINT ─────────── */

  async findAllCustomerComplaints(query) {
    const { search, status, severity, page = 1, limit = 50 } = query
    const where = {}
    if (search) {
      where[Op.or] = [
        { complaintNumber: { [Op.iLike]: `%${search}%` } },
        { partNumber: { [Op.iLike]: `%${search}%` } },
        { customerName: { [Op.iLike]: `%${search}%` } },
        { description: { [Op.iLike]: `%${search}%` } },
      ]
    }
    if (status) where.status = status
    if (severity) where.severity = severity
    const offset = (page - 1) * limit
    const { rows, count } = await CustomerComplaint.findAndCountAll({ where, offset, limit: parseInt(limit), order: [['createdAt', 'DESC']] })
    return { data: rows, total: count, page: parseInt(page), limit: parseInt(limit) }
  }

  async nextComplaintNumber() {
    const today = new Date().toISOString().slice(0, 10).replace(/-/g, '')
    const prefix = withPlantPrefix(`CC-${today}-`)
    const last = await CustomerComplaint.findOne({ where: { complaintNumber: { [Op.like]: `${prefix}%` } }, order: [['complaintNumber', 'DESC']] })
    let seq = 1
    if (last) {
      const match = last.complaintNumber.match(/(\d+)$/)
      if (match) seq = parseInt(match[1], 10) + 1
    }
    return `${prefix}${String(seq).padStart(3, '0')}`
  }

  async createCustomerComplaint(data) {
    const { complaintNumber, preventiveActions, ...rest } = data
    const finalComplaintNumber = complaintNumber || await this.nextComplaintNumber()
    const complaint = await CustomerComplaint.create({ ...rest, complaintNumber: finalComplaintNumber })
    if (Array.isArray(preventiveActions) && preventiveActions.length > 0) {
      await PreventiveAction.bulkCreate(preventiveActions.map((pa) => ({ ...pa, complaintId: complaint.id })))
    }
    const result = await this.findCustomerComplaintById(complaint.id)
    try {
      const { emitEvent } = require('@aerospace/shared-utils')
      await emitEvent('quality.customer_complaint.created', {
        complaintId: result.id,
        complaintNumber: result.complaintNumber,
        customerName: result.customerName,
        productName: result.productName,
        severity: result.severity,
      })
    } catch (e) {
      console.warn('Kafka emit failed:', e.message)
    }
    return result
  }

  async findCustomerComplaintById(id) {
    const complaint = await CustomerComplaint.findByPk(id, {
      include: [{ model: PreventiveAction, as: 'preventiveActions', required: false }]
    })
    if (!complaint) throw new NotFoundError('CustomerComplaint')
    await decryptAssociations(complaint)
    return complaint
  }

  async updateCustomerComplaint(id, data) {
    const complaint = await this.findCustomerComplaintById(id)
    await complaint.update(data)
    return this.findCustomerComplaintById(id)
  }

  async deleteCustomerComplaint(id) {
    const complaint = await this.findCustomerComplaintById(id)
    await complaint.destroy()
    return { id }
  }

  async escalateComplaintToNCR(complaintId, meta) {
    const complaint = await this.findCustomerComplaintById(complaintId)
    if (complaint.ncrId) throw new ValidationError('Complaint already escalated to NCR')
    
    const ncr = await this.createNonConformanceReport({
      source: 'customer_complaint',
      sourceReferenceId: complaint.id,
      sourceReferenceNo: complaint.complaintNumber,
      partNumber: complaint.partNumber,
      partName: complaint.partName,
      description: complaint.description,
      severity: complaint.severity,
      status: 'open',
      raisedBy: meta?.email || meta?.userId || 'system',
      raisedDate: new Date().toISOString().slice(0, 10),
    }, meta)

    await complaint.update({ status: 'ncr_raised', ncrId: ncr.id })
    return { ncr, complaint: await this.findCustomerComplaintById(complaintId) }
  }

  /* ─────────── AUTO-CREATION HOOKS ─────────── */

  async maybeCreateNCRFromIncomingInspection(inspection) {
    if (inspection.result === 'Rejected') {
      const existing = await NonConformanceReport.findOne({ 
        where: { source: 'incoming_inspection', sourceReferenceId: inspection.id } 
      })
      if (!existing) {
        return this.createNonConformanceReport({
          source: 'incoming_inspection',
          sourceReferenceId: inspection.id,
          sourceReferenceNo: inspection.inspectionNo,
          partNumber: inspection.partNumber,
          description: `Incoming inspection ${inspection.inspectionNo} failed: ${inspection.rejectionReason || 'Quality check failed'}`,
          severity: 'major',
          status: 'open',
          raisedBy: inspection.inspectedBy || 'system',
          raisedDate: inspection.date,
        }, { email: inspection.inspectedBy || 'system', userId: 'system' })
      }
    }
  }

  async maybeCreateNCRFromInprocessInspection(inspection) {
    if (inspection.result === 'Rejected') {
      const existing = await NonConformanceReport.findOne({ 
        where: { source: 'inprocess_inspection', sourceReferenceId: inspection.id } 
      })
      if (!existing) {
        return this.createNonConformanceReport({
          source: 'inprocess_inspection',
          sourceReferenceId: inspection.id,
          sourceReferenceNo: inspection.inspectionNo,
          partNumber: inspection.partNumber,
          description: `In-process inspection ${inspection.inspectionNo} failed: ${inspection.rejectionReason || 'Quality check failed'}`,
          severity: 'major',
          status: 'open',
          raisedBy: inspection.inspectedBy || 'system',
          raisedDate: inspection.date,
        }, { email: inspection.inspectedBy || 'system', userId: 'system' })
      }
    }
  }

  async maybeCreateNCRFromFinalInspection(inspection) {
    if (inspection.result === 'Rejected') {
      const existing = await NonConformanceReport.findOne({ 
        where: { source: 'final_inspection', sourceReferenceId: inspection.id } 
      })
      if (!existing) {
        return this.createNonConformanceReport({
          source: 'final_inspection',
          sourceReferenceId: inspection.id,
          sourceReferenceNo: inspection.inspectionNo,
          partNumber: inspection.partNumber,
          description: `Final inspection ${inspection.inspectionNo} failed: ${inspection.rejectionReason || 'Quality check failed'}`,
          severity: 'critical',
          status: 'open',
          raisedBy: inspection.inspectedBy || 'system',
          raisedDate: inspection.date,
        }, { email: inspection.inspectedBy || 'system', userId: 'system' })
      }
    }
  }

  /* ─────────── 8D REPORT CRUD ─────────── */

  async findAllEightDReports(query) {
    const { search, status, defectCategory, page = 1, limit = 50 } = query
    const where = {}
    if (search) {
      where[Op.or] = [
        { reportNo: { [Op.iLike]: `%${search}%` } },
        { productNumber: { [Op.iLike]: `%${search}%` } },
        { defectDescription: { [Op.iLike]: `%${search}%` } },
        { customerName: { [Op.iLike]: `%${search}%` } },
      ]
    }
    if (status) where.status = status
    if (defectCategory) where.defectCategory = defectCategory
    const offset = (page - 1) * limit
    const { rows, count } = await EightDReport.findAndCountAll({ where, offset, limit: parseInt(limit), order: [['createdAt', 'DESC']] })
    await decryptAssociations(rows)
    return { data: rows, total: count, page: parseInt(page), limit: parseInt(limit) }
  }

  async nextEightDNumber() {
    const year = new Date().getFullYear()
    const prefix = withPlantPrefix(`8D-${year}-`)
    const last = await EightDReport.findOne({ where: { reportNo: { [Op.like]: `${prefix}%` } }, order: [['reportNo', 'DESC']], paranoid: false })
    let seq = 1
    if (last) {
      const match = last.reportNo.match(/(\d+)$/)
      if (match) seq = parseInt(match[1], 10) + 1
    }
    return `${prefix}${String(seq).padStart(4, '0')}`
  }

  async createEightDReport(data, meta) {
    const { teamMembers, icaActions, whyRows, correctiveActions, similarProcesses, ...headerData } = data
    const reportNo = await this.nextEightDNumber()
    const report = await EightDReport.create({ ...headerData, reportNo, dateOfComplaint: headerData.dateOfComplaint || new Date().toISOString().slice(0, 10) })

    if (teamMembers?.length) {
      await EightDTeamMember.bulkCreate(teamMembers.map((m) => ({ ...m, reportId: report.id })))
    }
    if (icaActions?.length) {
      await EightDIcaAction.bulkCreate(icaActions.map((a) => ({ ...a, reportId: report.id })))
    }
    if (whyRows?.length) {
      await EightDWhyRow.bulkCreate(whyRows.map((r) => ({ ...r, reportId: report.id })))
    }
    if (correctiveActions?.length) {
      await EightDCorrectiveAction.bulkCreate(correctiveActions.map((a) => ({ ...a, reportId: report.id })))
    }
    if (similarProcesses?.length) {
      await EightDSimilarProcess.bulkCreate(similarProcesses.map((s) => ({ ...s, reportId: report.id })))
    }

    try {
      const { emitEvent } = require('@aerospace/shared-utils')
      await emitEvent('quality.8d.created', { reportId: report.id, reportNo: report.reportNo, productNumber: report.productNumber, raisedBy: meta?.email || meta?.userId || 'system' })
    } catch (e) { console.warn('Kafka emit failed:', e.message) }
    return this.findEightDReportById(report.id)
  }

  async findEightDReportById(id) {
    const report = await EightDReport.findByPk(id, {
      include: [
        { model: EightDTeamMember, as: 'teamMembers' },
        { model: EightDIcaAction, as: 'icaActions' },
        { model: EightDWhyRow, as: 'whyRows' },
        { model: EightDCorrectiveAction, as: 'correctiveActions' },
        { model: EightDSimilarProcess, as: 'similarProcesses' },
      ],
    })
    if (!report) throw new NotFoundError('EightDReport')
    await decryptAssociations(report)
    return report
  }

  async updateEightDReport(id, data, meta) {
    const { teamMembers, icaActions, whyRows, correctiveActions, similarProcesses, ...headerData } = data
    const existing = await this.findEightDReportById(id)
    const oldStatus = existing.status

    if (headerData.status === 'closed') {
      if (!headerData.allSectionsCompleted) throw new ValidationError('allSectionsCompleted must be true to close the report')
      if (!headerData.approvedBy) throw new ValidationError('approvedBy is required to close the report')
      if (!headerData.dateOfClosure) throw new ValidationError('dateOfClosure is required to close the report')
    }

    await EightDReport.update(headerData, { where: { id } })

    if (teamMembers !== undefined) {
      await EightDTeamMember.destroy({ where: { reportId: id }, force: true })
      if (teamMembers.length) await EightDTeamMember.bulkCreate(teamMembers.map(({ id: _id, ...m }) => ({ ...m, reportId: id })))
    }
    if (icaActions !== undefined) {
      await EightDIcaAction.destroy({ where: { reportId: id }, force: true })
      if (icaActions.length) await EightDIcaAction.bulkCreate(icaActions.map(({ id: _id, ...a }) => ({ ...a, reportId: id })))
    }
    if (whyRows !== undefined) {
      await EightDWhyRow.destroy({ where: { reportId: id }, force: true })
      if (whyRows.length) await EightDWhyRow.bulkCreate(whyRows.map(({ id: _id, ...r }) => ({ ...r, reportId: id })))
    }
    if (correctiveActions !== undefined) {
      await EightDCorrectiveAction.destroy({ where: { reportId: id }, force: true })
      if (correctiveActions.length) await EightDCorrectiveAction.bulkCreate(correctiveActions.map(({ id: _id, ...a }) => ({ ...a, reportId: id })))
    }
    if (similarProcesses !== undefined) {
      await EightDSimilarProcess.destroy({ where: { reportId: id }, force: true })
      if (similarProcesses.length) await EightDSimilarProcess.bulkCreate(similarProcesses.map(({ id: _id, ...s }) => ({ ...s, reportId: id })))
    }

    const result = await this.findEightDReportById(id)
    if (headerData.status && headerData.status !== oldStatus) {
      try { const { emitEvent } = require('@aerospace/shared-utils'); await emitEvent('quality.8d.status_changed', { reportId: id, reportNo: result.reportNo, oldStatus, newStatus: headerData.status }) } catch {}
    }
    return result
  }

  async updateEightDSection(id, data, meta) {
    const { header, ...rest } = data
    return this.updateEightDReport(id, { ...header, ...rest }, meta)
  }

  async deleteEightDReport(id) {
    const report = await this.findEightDReportById(id)
    await EightDTeamMember.destroy({ where: { reportId: id } })
    await EightDIcaAction.destroy({ where: { reportId: id } })
    await EightDWhyRow.destroy({ where: { reportId: id } })
    await EightDCorrectiveAction.destroy({ where: { reportId: id } })
    await EightDSimilarProcess.destroy({ where: { reportId: id } })
    await report.destroy()
    return { id }
  }

  async exportEightDReportExcel(id, res) {
    const report = await this.findEightDReportById(id)
    const docSeries = await resolveDocumentSeries('quality.eight_d_report')
    const ExcelJS = require('exceljs')
    const wb = new ExcelJS.Workbook()
    const ws = wb.addWorksheet('8D Report')

    ws.columns = [
      { header: 'Section', key: 'section', width: 20 },
      { header: 'Field', key: 'field', width: 30 },
      { header: 'Value', key: 'value', width: 50 },
    ]

    const headerStyle = { font: { bold: true, color: { argb: 'FF1B2A4A' } }, fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFD4AF37' } } }

    const addRow = (section, field, value) => {
      const row = ws.addRow({ section, field, value: value ?? '' })
      if (section && !field) {
        row.eachCell((cell) => { Object.assign(cell, headerStyle); cell.font = headerStyle.font; cell.fill = headerStyle.fill })
      }
    }

    addRow('HEADER', '', '')
    addRow('', 'Report No', report.reportNo)
    addRow('', 'Product Number', report.productNumber)
    addRow('', 'Product Name', report.productName)
    addRow('', 'Customer', report.customerName)
    addRow('', 'Date of Complaint', report.dateOfComplaint)
    addRow('', 'Target Closure Date', report.targetClosureDate)
    addRow('', 'Quantity Affected', report.quantityAffected)
    addRow('', 'Defect Description', report.defectDescription)
    addRow('', 'Defect Category', report.defectCategory)

    addRow('D1 — TEAM FORMATION', '', '')
    report.teamMembers?.forEach((m, i) => addRow('', `Member ${i + 1}`, `${m.employeeName || ''} — ${m.role || ''}`))

    addRow('D2 — PROBLEM DESCRIPTION', '', '')
    addRow('', 'Defect Description', report.defectDescription)

    addRow('D3 — INTERIM CONTAINMENT', '', '')
    report.icaActions?.forEach((a, i) => addRow('', `ICA ${i + 1}`, a.actionText))
    addRow('', 'Verified By', report.icaVerifiedBy)
    addRow('', 'Verified Date', report.icaVerifiedDate)
    addRow('', 'ICA Effective', report.icaEffective ? 'Yes' : 'No')

    addRow('D4 — ROOT CAUSE (5-WHY)', '', '')
    report.whyRows?.forEach((r, i) => addRow('', `Why ${i + 1}`, `${r.whyText || ''} → ${r.rootCause || ''}`))
    addRow('', 'Occurrence Root Cause', report.occurrenceRootCause)
    addRow('', 'Escape Root Cause', report.escapeRootCause)

    addRow('D5 — CORRECTIVE ACTIONS', '', '')
    report.correctiveActions?.forEach((a, i) => {
      addRow('', `Action ${i + 1}`, `Responsible: ${a.responsible || ''} | ${a.action || ''} | Target: ${a.targetDate || ''} | ${a.remarks || ''}`)
    })

    addRow('D6 — IMPLEMENTATION & VERIFICATION', '', '')
    addRow('', 'Action Implemented', report.actionImplemented ? 'Yes' : 'No')
    addRow('', 'Effectiveness Verified', report.effectivenessVerified ? 'Yes' : 'No')
    addRow('', 'Control Plan Updated', report.controlPlanUpdated ? `Yes (${report.controlPlanRevNo || ''})` : 'No')
    addRow('', 'PFMEA Updated', report.pfmeaUpdated ? `Yes (${report.pfmeaRevNo || ''})` : 'No')
    addRow('', 'Verified By SQE', report.verifiedBySqe)

    addRow('D7 — PREVENT RECURRENCE', '', '')
    report.similarProcesses?.forEach((s, i) => addRow('', `Similar ${i + 1}`, `${s.productNumber || ''} — ${s.processName || ''}`))
    addRow('', 'Documents Updated', (report.documentsUpdated || []).join(', '))

    addRow('D8 — CLOSURE', '', '')
    addRow('', 'All Sections Completed', report.allSectionsCompleted ? 'Yes' : 'No')
    addRow('', 'Approved By', report.approvedBy)
    addRow('', 'Date of Closure', report.dateOfClosure)
    addRow('', 'Status', report.status)

    if (docSeries) addRow('', 'Doc No', docSeries)
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
    res.setHeader('Content-Disposition', `attachment; filename=8D-Report-${report.reportNo}.xlsx`)
    await wb.xlsx.write(res)
    res.end()
  }

  async exportEightDReportPdf(id, res) {
    const report = await this.findEightDReportById(id)
    const docSeries = await resolveDocumentSeries('quality.eight_d_report')
    const PDFDocument = require('pdfkit')
    const doc = new PDFDocument({ margin: 40, size: 'A4', bufferPages: true })

    res.setHeader('Content-Type', 'application/pdf')
    res.setHeader('Content-Disposition', `attachment; filename=8D-Report-${report.reportNo}.pdf`)
    doc.pipe(res)

    const W = doc.page.width - 80
    const L = 40
    const navy = '#1B2A4A'
    const gold = '#D4AF37'
    const gray = '#666666'
    const lightGray = '#F5F5F5'
    const border = '#B0B0B0'
    const BOTTOM = doc.page.height - 58

    /* ── HEADER BAR ── */
    doc.rect(L, 40, W, 36).fill(navy)
    doc.fontSize(14).font('Helvetica-Bold').fillColor('#FFFFFF').text('8D CORRECTIVE ACTION REPORT', L + 12, 48, { width: W - 24 })
    doc.fontSize(8).font('Helvetica').fillColor('#FFFFFF').text(report.reportNo, L + 12, 64, { width: W - 24, align: 'right' })
    doc.fillColor('#000000')

    /* ── META ROW ── */
    doc.y = 84
    doc.rect(L, 82, W, 16).fill('#FAFAFA')
    doc.rect(L, 82, W, 16).strokeColor(border).lineWidth(0.6).stroke()
    doc.fontSize(8).font('Helvetica').fillColor(gray)
    doc.text(`Status: ${report.status.replace(/_/g, ' ').toUpperCase()}`, L, 86, { continued: true })
    doc.text(`  |  Date: ${report.dateOfComplaint || '-'}  |  Target: ${report.targetClosureDate || '-'}  |  Qty: ${report.quantityAffected || '-'}`, { continued: false })
    doc.fillColor('#000000')
    doc.y = 98
    doc.moveTo(L, doc.y).lineTo(L + W, doc.y).strokeColor(gold).lineWidth(1.5).stroke()
    doc.moveDown(0.4)

    const sectionHeader = (title) => {
      const h = 18
      if (doc.y + 6 + h + 40 > BOTTOM) doc.addPage()
      let y = doc.y
      if (y > 45) y += 6
      doc.rect(L, y, W, h).fill(navy)
      doc.fontSize(9).font('Helvetica-Bold').fillColor('#FFFFFF').text(title, L + 8, y + 4.5, { width: W - 16, lineBreak: false })
      doc.fillColor('#000000')
      doc.y = y + h + 3
    }

    const str = (v) => (v === null || v === undefined || v === '' ? '-' : String(v))

    const lead = (rowH, gap) => {
      if (doc.y + gap + rowH > BOTTOM) doc.addPage()
      const y = doc.y
      return y > 45 ? y + gap : y
    }

    const fieldRow = (label, value, opts = {}) => {
      const labelW = opts.labelW || 130
      const valueW = W - labelW
      const padX = 5
      const padY = 4
      doc.fontSize(8).font('Helvetica-Bold')
      const labelH = doc.heightOfString(label, { width: labelW - padX * 2 })
      doc.font('Helvetica')
      const valueH = doc.heightOfString(str(value), { width: valueW - padX * 2, lineGap: 1 })
      const rowH = Math.max(labelH, valueH) + padY * 2
      const y = lead(rowH, 4)
      doc.rect(L, y, labelW, rowH).fill('#F7F7F7')
      doc.rect(L, y, W, rowH).strokeColor(border).lineWidth(0.6).stroke()
      doc.moveTo(L + labelW, y).lineTo(L + labelW, y + rowH).strokeColor(border).lineWidth(0.6).stroke()
      doc.fontSize(8).font('Helvetica-Bold').fillColor(gray).text(label, L + padX, y + padY, { width: labelW - padX * 2 })
      doc.font('Helvetica').fillColor('#222222').text(str(value), L + labelW + padX, y + padY, { width: valueW - padX * 2, lineGap: 1 })
      doc.fillColor('#000000')
      doc.y = y + rowH
    }

    const keyValueRow = (pairs) => {
      const colW = W / pairs.length
      const padX = 5
      doc.fontSize(7).font('Helvetica-Bold')
      const labelHs = pairs.map((p) => doc.heightOfString(p.label, { width: colW - padX * 2 }))
      doc.fontSize(8).font('Helvetica')
      const valueHs = pairs.map((p) => doc.heightOfString(str(p.value), { width: colW - padX * 2, lineGap: 1 }))
      const maxLabelH = Math.max(...labelHs)
      const maxValueH = Math.max(...valueHs)
      const labelZone = maxLabelH + 9
      const rowH = labelZone + 3 + maxValueH + 4
      const y = lead(rowH, 4)
      doc.rect(L, y, W, labelZone).fill('#F7F7F7')
      doc.moveTo(L, y + labelZone).lineTo(L + W, y + labelZone).strokeColor(border).lineWidth(0.6).stroke()
      pairs.forEach((p, i) => {
        if (i === 0) return
        const x = L + i * colW
        doc.moveTo(x, y).lineTo(x, y + rowH).strokeColor(border).lineWidth(0.6).stroke()
      })
      doc.rect(L, y, W, rowH).strokeColor(border).lineWidth(0.6).stroke()
      pairs.forEach((p, i) => {
        const x = L + i * colW
        doc.fontSize(7).font('Helvetica-Bold').fillColor(gray).text(p.label, x + padX, y + 3, { width: colW - padX * 2, lineBreak: false })
        doc.fontSize(8).font('Helvetica').fillColor('#222222').text(str(p.value), x + padX, y + labelZone + 3, { width: colW - padX * 2, lineGap: 1 })
      })
      doc.fillColor('#000000')
      doc.y = y + rowH
    }

    const tableRow = (cols, isHeader = false) => {
      const colW = W / cols.length
      const padX = 4
      const padY = 3
      doc.fontSize(7).font(isHeader ? 'Helvetica-Bold' : 'Helvetica')
      const cellHs = cols.map((c) => doc.heightOfString(str(c), { width: colW - padX * 2, lineGap: 1 }))
      const rowH = Math.max(...cellHs) + padY * 2
      if (doc.y + (isHeader ? rowH + 20 : rowH) > BOTTOM) doc.addPage()
      const y = doc.y
      if (isHeader) doc.rect(L, y, W, rowH).fill(lightGray)
      cols.forEach((c, i) => {
        const x = L + i * colW
        if (i > 0) doc.moveTo(x, y).lineTo(x, y + rowH).strokeColor(border).lineWidth(0.5).stroke()
        doc.fontSize(7).font(isHeader ? 'Helvetica-Bold' : 'Helvetica').fillColor(isHeader ? '#555555' : '#333333')
          .text(str(c), x + padX, y + padY, { width: colW - padX * 2, lineGap: 1 })
      })
      doc.rect(L, y, W, rowH).strokeColor(border).lineWidth(0.5).stroke()
      doc.y = y + rowH
    }

    /* ═══ HEADER ═══ */
    sectionHeader('HEADER — Report Information')
    keyValueRow([
      { label: 'Product No', value: report.productNumber },
      { label: 'Product Name', value: report.productName },
      { label: 'Customer', value: report.customerName },
    ])
    keyValueRow([
      { label: 'Defect Category', value: report.defectCategory },
      { label: 'Qty Affected', value: String(report.quantityAffected || '-') },
      { label: 'Report No', value: report.reportNo },
    ])
    fieldRow('Defect Description', report.defectDescription, { labelW: 110 })
    doc.moveDown(0.3)

    /* ═══ D1 ═══ */
    sectionHeader('D1 — Team Formation')
    if (report.teamMembers?.length) {
      tableRow(['#', 'Employee', 'Department', 'Role'], true)
      report.teamMembers.forEach((m, i) => tableRow([String(i + 1), m.employeeName || '-', m.department || '-', m.role || '-']))
    } else {
      doc.fontSize(8).font('Helvetica-Oblique').fillColor(gray).text('No team members added.', L, doc.y).fillColor('#000')
      doc.moveDown(0.3)
    }

    /* ═══ D2 ═══ */
    sectionHeader('D2 — Problem Description')
    fieldRow('Defect Description', report.defectDescription, { labelW: 110 })
    doc.moveDown(0.3)

    /* ═══ D3 ═══ */
    sectionHeader('D3 — Interim Containment Action (ICA)')
    if (report.icaActions?.length) {
      tableRow(['#', 'Action'], true)
      report.icaActions.forEach((a, i) => tableRow([String(i + 1), a.actionText || '-']))
    }
    keyValueRow([
      { label: 'Verified By', value: report.icaVerifiedBy },
      { label: 'Verified Date', value: report.icaVerifiedDate },
      { label: 'Effective', value: report.icaEffective ? 'Yes' : 'No' },
    ])
    doc.moveDown(0.3)

    /* ═══ D4 ═══ */
    sectionHeader('D4 — Root Cause Analysis (5-Why)')
    if (report.whyRows?.length) {
      tableRow(['#', 'Why', 'Root Cause'], true)
      report.whyRows.forEach((r, i) => tableRow([String(i + 1), r.whyText || '-', r.rootCause || '-']))
    }
    fieldRow('Occurrence Root Cause', report.occurrenceRootCause, { labelW: 130 })
    fieldRow('Escape Root Cause', report.escapeRootCause, { labelW: 130 })
    doc.moveDown(0.3)

    /* ═══ D5 ═══ */
    sectionHeader('D5 — Corrective Action Plan')
    if (report.correctiveActions?.length) {
      tableRow(['#', 'Responsible', 'Action', 'Target Date', 'Remarks'], true)
      report.correctiveActions.forEach((a, i) => tableRow([String(i + 1), a.responsible || '-', a.action || '-', a.targetDate || '-', a.remarks || '-']))
    } else {
      doc.fontSize(8).font('Helvetica-Oblique').fillColor(gray).text('No corrective actions added.', L, doc.y).fillColor('#000')
      doc.moveDown(0.3)
    }

    /* ═══ D6 ═══ */
    sectionHeader('D6 — Implementation & Verification')
    keyValueRow([
      { label: 'Action Implemented', value: report.actionImplemented ? 'Yes' : 'No' },
      { label: 'Effectiveness Verified', value: report.effectivenessVerified ? 'Yes' : 'No' },
    ])
    keyValueRow([
      { label: 'Control Plan Updated', value: report.controlPlanUpdated ? `Yes (Rev ${report.controlPlanRevNo || ''})` : 'No' },
      { label: 'PFMEA Updated', value: report.pfmeaUpdated ? `Yes (Rev ${report.pfmeaRevNo || ''})` : 'No' },
    ])
    keyValueRow([
      { label: 'Verified By SQE', value: report.verifiedBySqe },
      { label: 'SQE Verified Date', value: report.sqeVerifiedDate },
    ])
    doc.moveDown(0.3)

    /* ═══ D7 ═══ */
    sectionHeader('D7 — Prevent Recurrence (Horizontal Deployment)')
    if (report.similarProcesses?.length) {
      tableRow(['#', 'Product', 'Process Name'], true)
      report.similarProcesses.forEach((s, i) => tableRow([String(i + 1), s.productNumber || '-', s.processName || '-']))
    }
    fieldRow('Documents Updated', (report.documentsUpdated || []).join(', '), { labelW: 110 })
    doc.moveDown(0.3)

    /* ═══ D8 ═══ */
    sectionHeader('D8 — Closure & Team Recognition')
    keyValueRow([
      { label: 'All Sections Completed', value: report.allSectionsCompleted ? 'Yes' : 'No' },
      { label: 'Approved By', value: report.approvedBy },
      { label: 'Date of Closure', value: report.dateOfClosure },
    ])

    /* ── FOOTER ── */
    const totalPages = doc.bufferedPageRange().count
    for (let i = 0; i < totalPages; i++) {
      doc.switchToPage(i)
      doc.moveTo(L, doc.page.height - 38).lineTo(L + W, doc.page.height - 38).strokeColor(gold).lineWidth(0.5).stroke()
      doc.fontSize(7).font('Helvetica').fillColor(gray)
      if (docSeries) doc.text(`Doc No: ${docSeries}`, L, doc.page.height - 63, { width: W, align: 'center', lineBreak: false })
      doc.text(`8D-Report ${report.reportNo}  |  Page ${i + 1} of ${totalPages}`, L, doc.page.height - 52, { width: W, align: 'center', lineBreak: false })
      doc.fillColor('#000000')
    }

    doc.end()
  }

  /* ═══════════════════════ FG CREDIT ═══════════════════════ */

  async nextFgCreditNo() {
    const today = new Date().toISOString().slice(0, 10).replace(/-/g, '')
    const prefix = withPlantPrefix(`FGC-${today}-`)
    const last = await FGCredit.findOne({ where: { fgCreditNo: { [Op.like]: `${prefix}%` } }, order: [['fgCreditNo', 'DESC']], paranoid: false })
    let seq = 1
    if (last?.fgCreditNo) {
      const match = last.fgCreditNo.match(/(\d+)$/)
      if (match) seq = parseInt(match[1], 10) + 1
    }
    return `${prefix}${String(seq).padStart(3, '0')}`
  }

  async findAllFGCredits(query) {
    const { search, status, page = 1, limit = 100 } = query
    const where = {}
    if (search) {
      where[Op.or] = [
        { fgCreditNo: { [Op.iLike]: `%${search}%` } },
        { partNumber: { [Op.iLike]: `%${search}%` } },
        { partNumberName: { [Op.iLike]: `%${search}%` } },
        { workOrderBatchNumber: { [Op.iLike]: `%${search}%` } },
        { customerName: { [Op.iLike]: `%${search}%` } },
      ]
    }
    if (status) where.status = status
    const offset = (page - 1) * limit
    const { rows, count } = await FGCredit.findAndCountAll({ where, offset, limit: parseInt(limit), order: [['createdAt', 'DESC']] })
    return { data: rows, total: count, page: parseInt(page), limit: parseInt(limit) }
  }

  async createFGCredit(data) {
    const fgCreditNo = data.fgCreditNo || await this.nextFgCreditNo()
    const record = await FGCredit.create({ ...data, fgCreditNo })
    return record
  }

  async findFGCreditById(id) {
    const record = await FGCredit.findByPk(id)
    if (!record) throw new NotFoundError('FG Credit record not found')
    return record
  }

  async updateFGCredit(id, data) {
    const record = await this.findFGCreditById(id)
    await record.update(data)
    return record
  }

  async deleteFGCredit(id) {
    const record = await this.findFGCreditById(id)
    await record.destroy()
    return record
  }

  async assertFinalLogsEntered(inspection) {
    const bn = inspection.workOrderBatchNumber
    if (!bn) return
    const rcScope = getPlantSqlFilter('rc.plant_id')
    const [rcs] = await sequelize.query(
      `SELECT rc.id, rc.route_card_no AS "routeCardNo", rc.batch_id AS "batchId"
       FROM route_cards rc
       WHERE rc.deleted_at IS NULL${rcScope.clause}
         AND (rc.work_order_batch_number = :bn
              OR rc.batch_id IN (SELECT id FROM production_batches WHERE batch_number = :bn${rcScope.clause}))
       ORDER BY rc.created_at DESC LIMIT 1`,
      { replacements: { bn, ...rcScope.replacements } }
    )
    if (!rcs || !rcs.length) return
    const lineScope = getPlantSqlFilter('plant_id')
    const [lineRows] = await sequelize.query(
      `SELECT operation_detail AS "operationDetail" FROM route_card_lines WHERE route_card_id = :id AND is_final_inspection = true AND deleted_at IS NULL${lineScope.clause} LIMIT 1`,
      { replacements: { id: rcs[0].id, ...lineScope.replacements } }
    )
    if (!lineRows || !lineRows.length) return
    const finalOp = await this.maybeDecryptValue(lineRows[0].operationDetail)
    if (!finalOp) return
    const logScope = getPlantSqlFilter('plant_id')
    const [logRows] = await sequelize.query(
      `SELECT operation_detail AS "operationDetail", quantity_produced AS "quantityProduced" FROM log_entries WHERE route_card_no = :rcNo AND deleted_at IS NULL${logScope.clause}`,
      { replacements: { rcNo: rcs[0].routeCardNo, ...logScope.replacements } }
    )
    const norm = (s) => String(s || '').trim().toLowerCase()
    let produced = 0
    for (const row of logRows || []) {
      const op = await this.maybeDecryptValue(row.operationDetail)
      if (norm(op) === norm(finalOp)) produced += Number(row.quantityProduced) || 0
    }
    let target = 0
    if (rcs[0].batchId) {
      const batchScope = getPlantSqlFilter('plant_id')
      const [bRows] = await sequelize.query(
        `SELECT batch_quantity AS "batchQuantity" FROM production_batches WHERE id = :id AND deleted_at IS NULL${batchScope.clause}`,
        { replacements: { id: rcs[0].batchId, ...batchScope.replacements } }
      )
      if (bRows && bRows.length) target = Number(bRows[0].batchQuantity) || 0
    }
    const satisfied = target > 0 ? produced >= target : produced > 0
    if (!satisfied) {
      throw new ValidationError('Enter production logs for the final inspection process first, then move to FG.')
    }
  }

  async creditFromFinalInspection(finalInspectionId) {
    const inspection = await FinalInspection.findByPk(finalInspectionId)
    if (!inspection) throw new NotFoundError('Final inspection not found')
    if (inspection.status !== 'Completed') throw new ValidationError('Only completed final inspections can be moved to FG')
    const qtyAccepted = Number(inspection.quantityAccepted) || 0
    if (qtyAccepted <= 0) throw new ValidationError('No accepted quantity to credit')
    await this.assertFinalLogsEntered(inspection)
    const existing = await FGCredit.findOne({
      where: { finalInspectionId: inspection.id, status: { [Op.ne]: 'Cancelled' } },
      paranoid: false,
    })
    if (existing) throw new ValidationError('This inspection has already been moved to FG')

    const fgCreditNo = await this.nextFgCreditNo()
    const record = await FGCredit.create({
      fgCreditNo,
      date: new Date().toISOString().slice(0, 10),
      finalInspectionId: inspection.id,
      inspectionNo: inspection.inspectionNo,
      workOrderBatchNumber: inspection.workOrderBatchNumber,
      workOrderId: inspection.workOrderId,
      partNumber: inspection.partNumber,
      partNumberName: inspection.partNumberName || null,
      revision: inspection.revision || null,
      customerName: inspection.customerName || null,
      orderNumber: inspection.orderNumber || null,
      quantityInspected: Number(inspection.quantityInspected) || 0,
      quantityAccepted: qtyAccepted,
      quantityRejected: Number(inspection.quantityRejected) || 0,
      quantityCredited: qtyAccepted,
      unit: 'Nos',
      result: inspection.result,
      inspectedBy: inspection.inspectedBy || null,
      status: 'Credited',
    })
    return record
  }

  /* ─────────── TRACEABILITY (read-only) ─────────── */

  async searchTraceabilityBatches(search) {
    const term = String(search || '').trim()
    if (!term) return []
    const like = `%${term}%`
    const q = (sql, repl) => sequelize.query(sql, { replacements: repl }).then((r) => r[0])
    const woScope = getPlantSqlFilter('plant_id')
    const pbScope = getPlantSqlFilter('plant_id')
    const [woRows, pbRows] = await Promise.all([
      q(`SELECT DISTINCT work_order_batch_number AS batch FROM work_orders
         WHERE deleted_at IS NULL${woScope.clause} AND work_order_batch_number ILIKE :like
         ORDER BY work_order_batch_number LIMIT 15`, { like, ...woScope.replacements }),
      q(`SELECT DISTINCT batch_number AS batch FROM production_batches
         WHERE deleted_at IS NULL${pbScope.clause} AND batch_number ILIKE :like
         ORDER BY batch_number LIMIT 15`, { like, ...pbScope.replacements }),
    ])
    const seen = new Set()
    const out = []
    for (const r of [...woRows, ...pbRows]) {
      if (r.batch && !seen.has(r.batch)) { seen.add(r.batch); out.push(r.batch) }
    }
    return out.slice(0, 15)
  }

  async getBatchTraceability(batch) {
    const b = String(batch || '').trim()
    if (!b) throw new ValidationError('Batch number is required')

    const woCols = `id, work_order_batch_number AS "workOrderBatchNumber", customer_order_number AS "customerOrderNumber",
      product_id AS "productId", part_number_name AS "partNumberName", revision, quantity, work_order_date AS "workOrderDate"`
    const q = (sql, repl) => sequelize.query(sql, { replacements: repl }).then((r) => r[0])

    const woScope = getPlantSqlFilter('plant_id')
    const pbScope = getPlantSqlFilter('plant_id')
    const rcScope = getPlantSqlFilter('plant_id')
    const mrScope = getPlantSqlFilter('plant_id')
    const lineScope = getPlantSqlFilter('plant_id')
    const logScope = getPlantSqlFilter('plant_id')
    const ipiScope = getPlantSqlFilter('plant_id')
    const msScope = getPlantSqlFilter('plant_id')
    const invScope = getPlantSqlFilter('plant_id')
    const prodScope = getPlantSqlFilter('plant_id')

    /* 1. Resolve canonical batch keys (search may be a WO batch or a production batch) */
    const [woRows] = await sequelize.query(
      `SELECT ${woCols} FROM work_orders WHERE deleted_at IS NULL${woScope.clause} AND work_order_batch_number = :b
       ORDER BY created_at DESC LIMIT 1`, { replacements: { b, ...woScope.replacements } })
    let wo = woRows[0] || null

    const [pbRows] = await sequelize.query(
      `SELECT id, work_order_id AS "workOrderId", product_no AS "productNo", product_name AS "productName",
              batch_number AS "batchNumber", batch_quantity AS "batchQuantity", heat_code AS "heatCode", revision
       FROM production_batches WHERE deleted_at IS NULL${pbScope.clause} AND batch_number = :b
       ORDER BY created_at DESC LIMIT 1`, { replacements: { b, ...pbScope.replacements } })
    let pb = pbRows[0] || null

    const keys = new Set([b])
    const pbIds = []
    const linkedPbs = []
    const addPbs = (rows) => rows.forEach((r) => {
      keys.add(r.batchNumber)
      if (r.id && !pbIds.includes(r.id)) pbIds.push(r.id)
      if (r.id && !linkedPbs.some((p) => p.id === r.id)) linkedPbs.push(r)
    })
    const pbCols = `id, work_order_id AS "workOrderId", product_no AS "productNo", product_name AS "productName",
      batch_number AS "batchNumber", batch_quantity AS "batchQuantity", heat_code AS "heatCode", revision`
    const findWoByIdent = async (ident) => {
      const rows = await q(
        `SELECT ${woCols} FROM work_orders WHERE deleted_at IS NULL${woScope.clause} AND (id = :ident OR work_order_batch_number = :ident)
         ORDER BY created_at DESC LIMIT 1`, { ident, ...woScope.replacements })
      return rows[0] || null
    }

    if (pb) {
      keys.add(pb.batchNumber)
      if (!pbIds.includes(pb.id)) pbIds.push(pb.id)
      if (pb.workOrderId) {
        const linkedWo = await findWoByIdent(pb.workOrderId)
        if (linkedWo) { wo = wo || linkedWo; keys.add(linkedWo.workOrderBatchNumber) }
        addPbs(await q(
          `SELECT ${pbCols} FROM production_batches
           WHERE deleted_at IS NULL${pbScope.clause} AND work_order_id IN (:idents) ORDER BY created_at`,
          { idents: [pb.workOrderId, linkedWo?.id, linkedWo?.workOrderBatchNumber].filter(Boolean), ...pbScope.replacements }))
      }
    }
    if (wo) {
      keys.add(wo.workOrderBatchNumber)
      addPbs(await q(
        `SELECT ${pbCols} FROM production_batches
         WHERE deleted_at IS NULL${pbScope.clause} AND work_order_id IN (:idents) ORDER BY created_at`,
        { idents: [wo.id, wo.workOrderBatchNumber].filter(Boolean), ...pbScope.replacements }))
    }
    const keyList = [...keys].filter(Boolean)

    /* 2. Route cards for the resolved batch keys */
    const rcRepl = { keyList }
    let rcCond = 'work_order_batch_number IN (:keyList)'
    if (pbIds.length) { rcCond += ' OR batch_id IN (:pbIds)'; rcRepl.pbIds = pbIds }
    const rcRows = await q(
      `SELECT id, route_card_no AS "routeCardNo", work_order_batch_number AS "workOrderBatchNumber",
              batch_id AS "batchId", product_id AS "productId", part_number_name AS "partNumberName",
              revision, status, date_created AS "dateCreated"
       FROM route_cards WHERE deleted_at IS NULL${rcScope.clause} AND (${rcCond}) ORDER BY route_card_no`, { ...rcRepl, ...rcScope.replacements })

    /* Primary production batch for display: direct hit > referenced by a route card > only linked batch */
    if (!pb) {
      const rcBatchIds = new Set(rcRows.map((r) => r.batchId).filter(Boolean))
      pb = linkedPbs.find((p) => rcBatchIds.has(p.id)) || (linkedPbs.length === 1 ? linkedPbs[0] : null) || null
    }
    const pbNumById = new Map()
    if (pb) pbNumById.set(pb.id, pb.batchNumber)
    linkedPbs.forEach((p) => pbNumById.set(p.id, p.batchNumber))

    const rcNos = rcRows.map((r) => r.routeCardNo).filter(Boolean)
    const rcIds = rcRows.map((r) => r.id).filter(Boolean)

    /* 3. All section data in parallel */
    const ipiCond = pbIds.length ? 'OR batch_id IN (:pbIds)' : ''
    const [mrRows, lineRows, logRows, ipiRows, msRows, invRows] = await Promise.all([
      q(`SELECT mr_number AS "mrNumber", component_part_no AS "componentPartNo",
            component_part_name AS "componentPartName", unit,
            quantity_required AS "quantityRequired", quantity_total AS "quantityTotal",
            issued_quantity AS "issuedQuantity", status
         FROM material_requirements
         WHERE deleted_at IS NULL${mrScope.clause} AND (work_order_batch_number IN (:keyList) OR batch_number IN (:keyList))
         ORDER BY component_part_no`, { keyList, ...mrScope.replacements }),
      rcIds.length
        ? q(`SELECT id, route_card_id AS "routeCardId", sequence_no AS "sequenceNo",
                operation_detail AS "operationDetail", description, fixture_used AS "fixtureUsed",
                tool_list AS "toolList", machine_assigned AS "machineAssigned",
                accepted_qty AS "acceptedQty", rejected_qty AS "rejectedQty",
                status, is_final_inspection AS "isFinalInspection"
             FROM route_card_lines WHERE deleted_at IS NULL${lineScope.clause} AND route_card_id IN (:rcIds)
             ORDER BY route_card_id, sequence_no`, { rcIds, ...lineScope.replacements })
        : Promise.resolve([]),
      rcNos.length
        ? q(`SELECT log_no AS "logNo", date, end_date AS "endDate", route_card_no AS "routeCardNo",
                operation_detail AS "operationDetail", machine, operator_name AS "operatorName",
                start_time AS "startTime", end_time AS "endTime",
                quantity_produced AS "quantityProduced", quantity_rejected AS "quantityRejected",
                accepted_qty AS "acceptedQty", qa_by AS "qaBy"
             FROM log_entries WHERE deleted_at IS NULL${logScope.clause} AND route_card_no IN (:rcNos)
             ORDER BY date, log_no`, { rcNos, ...logScope.replacements })
        : Promise.resolve([]),
      q(`SELECT inspection_no AS "inspectionNo", operation_detail AS "operationDetail",
            batch_number AS "batchNumber", inspected_by AS "inspectedBy", status, result
         FROM inprocess_inspections
         WHERE deleted_at IS NULL${ipiScope.clause} AND (batch_number IN (:keyList) ${ipiCond})
         ORDER BY created_at`, { keyList, ...ipiScope.replacements, ...(pbIds.length ? { pbIds } : {}) }),
      q(`SELECT machine_name AS "machineName", shift, scheduled_date AS "scheduledDate"
         FROM machine_schedules WHERE deleted_at IS NULL${msScope.clause} AND work_order_batch_number IN (:keyList)
         ORDER BY scheduled_date`, { keyList, ...msScope.replacements }),
      q(`SELECT id, invoice_number AS "invoiceNumber", date::text AS "date",
            po_reference AS "poReference", customer_name AS "customerName",
            work_order_batch_number AS "workOrderBatchNumber", part_number_name AS "partNumberName",
            quantity, amount, tax_mode AS "taxMode",
            total_taxable AS "totalTaxable", total_discount AS "totalDiscount",
            cgst, sgst, igst, cess, other_charges AS "otherCharges",
            total_amount AS "totalAmount", notes, status
         FROM sale_invoices
         WHERE deleted_at IS NULL${invScope.clause} AND work_order_batch_number IN (:keyList)
         ORDER BY date DESC, created_at DESC`, { keyList, ...invScope.replacements }),
    ])

    /* Sales invoices linked to the batch/work order (read-only) */
    const salesInvoices = []
    if (invRows.length) {
      const invIds = invRows.map((r) => r.id)
      const invLines = await q(
        `SELECT sale_invoice_id AS "saleInvoiceId", sequence_no AS "sequenceNo", description,
                hsn_sac AS "hsnSac", unit, quantity, unit_price AS "unitPrice",
                discount_percent AS "discountPercent", taxable_amount AS "taxableAmount",
                tax_rate AS "taxRate", tax_amount AS "taxAmount", line_total AS "lineTotal"
         FROM sale_invoice_lines
         WHERE deleted_at IS NULL${invScope.clause} AND sale_invoice_id IN (:invIds)
         ORDER BY sale_invoice_id, sequence_no`, { invIds, ...invScope.replacements })
      const linesByInvoice = new Map()
      for (const line of invLines) {
        if (!linesByInvoice.has(line.saleInvoiceId)) linesByInvoice.set(line.saleInvoiceId, [])
        linesByInvoice.get(line.saleInvoiceId).push(line)
      }
      for (const inv of invRows) {
        salesInvoices.push({ ...inv, lines: linesByInvoice.get(inv.id) || [] })
      }
    }

    if (!wo && !pb && !rcRows.length && !mrRows.length && !ipiRows.length && !msRows.length) {
      throw new AppError(404, `No traceability data found for batch "${b}"`)
    }

    /* 4. Lookups: product names and operator employee codes */
    const productNos = new Set()
    if (pb?.productNo) productNos.add(pb.productNo)
    if (wo?.productId) productNos.add(wo.productId)
    rcRows.forEach((r) => r.productId && productNos.add(r.productId))
    const uuidRe = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
    const byNo = [...productNos].filter((s) => !uuidRe.test(s))
    const byId = [...productNos].filter((s) => uuidRe.test(s))
    const productMap = new Map()
    const prodConds = []
    const prodRepl = {}
    if (byNo.length) { prodConds.push('product_no IN (:byNo)'); prodRepl.byNo = byNo }
    if (byId.length) { prodConds.push('id IN (:byId)'); prodRepl.byId = byId }
    if (prodConds.length) {
      const rows = await q(
        `SELECT id, product_no AS "productNo", name FROM products
         WHERE deleted_at IS NULL${prodScope.clause} AND (${prodConds.join(' OR ')})`, { ...prodRepl, ...prodScope.replacements })
      rows.forEach((p) => { productMap.set(p.productNo, p); productMap.set(p.id, p) })
    }
    const resolveProduct = (key) => (key ? productMap.get(key) : null) || null

    const empMap = new Map()
    const userRows = await q(
      `SELECT first_name AS "firstName", last_name AS "lastName", employee_code AS "employeeCode"
       FROM users WHERE deleted_at IS NULL AND employee_code IS NOT NULL`)
    for (const u of userRows) {
      const first = await this.maybeDecryptValue(u.firstName)
      const last = await this.maybeDecryptValue(u.lastName)
      const code = await this.maybeDecryptValue(u.employeeCode)
      const name = `${first || ''} ${last || ''}`.trim().toLowerCase()
      if (name && code) empMap.set(name, code)
    }

    /* 5. Section 2 — supply chain per component */
    const comps = [...new Set(mrRows.map((r) => r.componentPartNo).filter(Boolean))]
    const inwardByPart = new Map()
    const heatByPart = new Map()
    const inspByPart = new Map()
    if (comps.length) {
      const piScope = getPlantSqlFilter('pi.plant_id')
      const milScope = getPlantSqlFilter('mil.plant_id')
      const iiScope = getPlantSqlFilter('plant_id')
      const [piRows, heatRows, iiRows] = await Promise.all([
        q(`SELECT DISTINCT ON (pil.part_number) pil.part_number AS "partNumber",
              pi.supplier_name AS "supplierName",
              po.po_number AS "poNumber", pi.order_number AS "orderNumber", pi.dc_reference AS "dcReference"
           FROM purchase_inward_lines pil
           JOIN purchase_inwards pi ON pi.id = pil.purchase_inward_id AND pi.deleted_at IS NULL
           LEFT JOIN purchase_orders po ON po.id = pi.purchase_order_id AND po.deleted_at IS NULL
           WHERE pil.deleted_at IS NULL${piScope.clause} AND pil.part_number IN (:comps)
           ORDER BY pil.part_number, pi.created_at DESC`, { comps, ...piScope.replacements }),
        q(`SELECT DISTINCT ON (mil.material_code) mil.material_code AS "materialCode",
              b.heat_number AS "heatNumber"
           FROM material_inward_lines mil
           JOIN batches b ON b.material_inward_line_id = mil.id AND b.deleted_at IS NULL
           WHERE mil.deleted_at IS NULL${milScope.clause} AND mil.material_code IN (:comps)
           ORDER BY mil.material_code, b.created_at DESC`, { comps, ...milScope.replacements }),
        q(`SELECT DISTINCT ON (part_number) part_number AS "partNumber",
              supplier_name AS "supplierName", order_number AS "orderNumber"
           FROM incoming_inspections WHERE deleted_at IS NULL${iiScope.clause} AND part_number IN (:comps)
           ORDER BY part_number, created_at DESC`, { comps, ...iiScope.replacements }),
      ])
      piRows.forEach((r) => inwardByPart.set(r.partNumber, r))
      heatRows.forEach((r) => heatByPart.set(r.materialCode, r.heatNumber))
      iiRows.forEach((r) => inspByPart.set(r.partNumber, r))
    }

    const rawMaterials = []
    const seenComp = new Set()
    for (const mr of mrRows) {
      const part = mr.componentPartNo
      if (!part || seenComp.has(part)) continue
      seenComp.add(part)
      const samePart = mrRows.filter((r) => r.componentPartNo === part)
      const inward = inwardByPart.get(part)
      const insp = inspByPart.get(part)
      rawMaterials.push({
        componentPartNo: part,
        componentPartName: mr.componentPartName || '—',
        supplierName: (await this.maybeDecryptValue(inward?.supplierName || insp?.supplierName || null)) || '—',
        poNumber: inward?.poNumber || inward?.orderNumber || insp?.orderNumber || '—',
        inwardNumber: inward?.dcReference || '—',
        supplierLot: (await this.maybeDecryptValue(heatByPart.get(part) || pb?.heatCode || null)) || '—',
        qtyConsumed: samePart.reduce((s, r) => s + Number(r.issuedQuantity || 0), 0),
        unit: mr.unit || 'Nos',
      })
    }

    /* 6. Decrypt operation / operator fields for sections 3 & 4 */
    const norm = (s) => String(s || '').trim().toLowerCase()
    const lines = []
    for (const row of lineRows) {
      lines.push({
        ...row,
        operationDetail: await this.maybeDecryptValue(row.operationDetail),
        description: await this.maybeDecryptValue(row.description),
        fixtureUsed: await this.maybeDecryptValue(row.fixtureUsed),
        toolList: await this.maybeDecryptValue(row.toolList),
      })
    }
    const logs = []
    for (const row of logRows) {
      logs.push({
        ...row,
        operationDetail: await this.maybeDecryptValue(row.operationDetail),
        operatorName: await this.maybeDecryptValue(row.operatorName),
        qaBy: await this.maybeDecryptValue(row.qaBy),
      })
    }
    const empId = (name) => {
      const k = String(name || '').trim().toLowerCase()
      return (k && empMap.get(k)) || '—'
    }
    const toolingOf = (line) => {
      const parts = [line?.fixtureUsed, line?.toolList].map((t) => String(t || '').trim()).filter(Boolean)
      return parts.length ? parts.join(' / ') : '—'
    }

    /* 7. Section 3 — process-wise routing traceability */
    const processes = []
    for (const rc of rcRows) {
      for (const line of lines.filter((l) => l.routeCardId === rc.id)) {
        const lineLogs = logs.filter(
          (l) => l.routeCardNo === rc.routeCardNo && norm(l.operationDetail) === norm(line.operationDetail)
        )
        const starts = lineLogs.map((l) => (l.date && l.startTime ? `${l.date} ${l.startTime}` : null)).filter(Boolean).sort()
        const ends = lineLogs.map((l) => ((l.endDate || l.date) && l.endTime ? `${l.endDate || l.date} ${l.endTime}` : null)).filter(Boolean).sort()
        const hasQty = (v) => v !== null && v !== undefined && v !== ''
        const approved = hasQty(line.acceptedQty)
          ? Number(line.acceptedQty)
          : lineLogs.reduce((s, l) => s + (hasQty(l.acceptedQty)
            ? Number(l.acceptedQty)
            : Number(l.quantityProduced || 0) - Number(l.quantityRejected || 0)), 0)
        const rejected = hasQty(line.rejectedQty)
          ? Number(line.rejectedQty)
          : lineLogs.reduce((s, l) => s + Number(l.quantityRejected || 0), 0)
        const operator = [...lineLogs].reverse().map((l) => String(l.operatorName || '').trim()).find(Boolean) || ''
        const ipiInspected = ipiRows.find((i) => norm(i.operationDetail) === norm(line.operationDetail))
        const inspectedBy = [...lineLogs].reverse().map((l) => String(l.qaBy || '').trim()).find(Boolean)
          || String(ipiInspected?.inspectedBy || '').trim() || ''
        processes.push({
          routeCardNo: rc.routeCardNo,
          sequenceNo: line.sequenceNo,
          operation: line.operationDetail || '—',
          machine: line.machineAssigned || lineLogs.map((l) => l.machine).find(Boolean) || '—',
          tooling: toolingOf(line),
          operator: operator || '—',
          operatorEmpId: empId(operator),
          startTime: starts[0] || '—',
          endTime: ends[ends.length - 1] || '—',
          approvedQty: approved,
          rejectedQty: rejected,
          inspectedBy: inspectedBy || '—',
          status: line.status || 'Pending',
        })
      }
    }

    /* 8. Section 4 — master production log */
    const rcByNo = new Map(rcRows.map((r) => [r.routeCardNo, r]))
    const productCode = pb?.productNo
      || resolveProduct(wo?.productId)?.productNo
      || resolveProduct(rcRows[0]?.productId)?.productNo
      || wo?.productId || rcRows[0]?.productId || '—'
    const productionLog = []
    for (const l of logs) {
      const rc = rcByNo.get(l.routeCardNo)
      const line = lines.find((x) => rc && x.routeCardId === rc.id && norm(x.operationDetail) === norm(l.operationDetail))
      const machine = l.machine || line?.machineAssigned || '—'
      const ms = msRows.find((m) => m.machineName && m.machineName === machine)
      const operator = String(l.operatorName || '').trim()
      productionLog.push({
        productionDate: l.date || '—',
        shift: ms?.shift || '—',
        workOrderNumber: wo?.workOrderBatchNumber || rc?.workOrderBatchNumber || '—',
        batchNumber: (rc?.batchId && pbNumById.get(rc.batchId)) || pb?.batchNumber || rc?.workOrderBatchNumber || b,
        productCode,
        sequenceNo: line?.sequenceNo ?? '—',
        operation: l.operationDetail || '—',
        machine,
        tooling: toolingOf(line),
        operator: operator || '—',
        operatorEmpId: empId(operator),
        specs: line?.description || '—',
        qtyProcessed: Number(l.quantityProduced || 0),
        scrap: Number(l.quantityRejected || 0),
      })
    }

    /* 9. Section 1 — identification */
    const productNameDirect = pb?.productName
      || resolveProduct(pb?.productNo)?.name
      || resolveProduct(rcRows[0]?.productId)?.name
      || resolveProduct(wo?.productId)?.name
      || null
    const partName = String(wo?.partNumberName || rcRows[0]?.partNumberName || '')
    const productName = productNameDirect
      || (partName.includes(' / ') ? partName.split(' / ').slice(1).join(' / ') : partName)
      || '—'

    return {
      searchedBatch: b,
      identification: {
        productCode,
        productName,
        batchNumber: pb?.batchNumber || wo?.workOrderBatchNumber || b,
        batchQuantity: pb?.batchQuantity || (wo?.quantity != null ? String(wo.quantity) : '—'),
        workOrderNumber: wo?.workOrderBatchNumber || rcRows[0]?.workOrderBatchNumber || '—',
        customerOrderNumber: wo?.customerOrderNumber || '—',
        revision: pb?.revision || wo?.revision || rcRows[0]?.revision || '—',
        workOrderDate: wo?.workOrderDate || '—',
      },
      rawMaterials,
      processes,
      productionLog,
      salesInvoices,
      counts: {
        rawMaterials: rawMaterials.length,
        processes: processes.length,
        productionLog: productionLog.length,
        salesInvoices: salesInvoices.length,
        routeCards: rcRows.length,
      },
      generatedAt: new Date().toISOString(),
    }
  }
}

module.exports = { QualityService, qualityService: new QualityService() }
