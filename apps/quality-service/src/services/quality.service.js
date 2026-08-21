const { Op } = require('sequelize')
const { sequelize, QualityPlan, QualityPlanLine, IncomingInspection, InprocessInspection, FinalInspection, InspectionReading, FAIReport, FAILine, DimensionReport, DimensionLine, Instrument, CalibrationPlan, CalibrationHistory, NonConformanceReport, CAPARecord, CustomerComplaint } = require('../models')
const { AppError, NotFoundError, ValidationError, createCachedResource, getRedisClient } = require('@aerospace/shared-utils')

const instrumentsCache = createCachedResource({ redisKey: 'quality:instruments', fetchFn: async () => {
  const { rows, count } = await Instrument.findAndCountAll({ order: [['instrumentName', 'ASC']] })
  return { data: rows, total: count }
} })

const calibrationPlansCache = createCachedResource({ redisKey: 'quality:calibration-plans', fetchFn: async () => {
  const { rows, count } = await CalibrationPlan.findAndCountAll({ order: [['nextDueDate', 'ASC']] })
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

function readingResult(line, actual) {
  const basic = parseFloat(line.basicDimn)
  const lower = parseFloat(line.tolLower)
  const upper = parseFloat(line.tolUpper)
  const val = parseFloat(actual)
  if ([basic, lower, upper, val].some((n) => Number.isNaN(n))) return 'Pass'
  return val < basic + lower || val > basic + upper ? 'Fail' : 'Pass'
}

function assertSamplesTested(plan, lines) {
  const required = plan.samplesRequired ? parseInt(plan.samplesRequired, 10) : 0
  if (!required) return
  const tested = new Set(lines.map((l) => l.serialNumber).filter(Boolean)).size
  if (tested < required) {
    throw new ValidationError(`Inspection cannot be completed: this quality plan requires ${required} serial number(s) to be tested (only ${tested} tested so far)`)
  }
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
  const total = readings.length
  const rejected = readings.filter((r) => r.result === 'Fail').length
  return {
    quantityChecked: total,
    quantityInspected: total,
    quantityAccepted: total - rejected,
    quantityRejected: rejected,
    result: rejected > 0 ? 'Rejected' : 'Accepted',
    ...(type === 'Final' ? {} : {}),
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
  assertReadingsComplete(stored.map((r) => r.toJSON()), planLines)
}

class QualityService {

  /* ─────────── QUALITY PLAN ─────────── */

  async nextPlanId() {
    const prefix = `QP-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-`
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
      where, offset, limit: parseInt(limit), order: [['planId', 'DESC']],
      include: [{ model: QualityPlanLine, as: 'lines' }],
    })
    const data = rows.map((r) => {
      const json = r.toJSON()
      return { ...json, lineCount: (json.lines || []).length }
    })
    return { data, total: count, page: parseInt(page), limit: parseInt(limit) }
  }

  async createQualityPlan(data) {
    const { lines = [], ...headerData } = data
    if (!headerData.planId) headerData.planId = await this.nextPlanId()
    const plan = await QualityPlan.create(headerData)
    if (lines.length) {
      await QualityPlanLine.bulkCreate(lines.map((l) => ({ ...l, qualityPlanId: plan.id })))
    }
    return this.findQualityPlanById(plan.id)
  }

  async findQualityPlanById(id) {
    const plan = await QualityPlan.findByPk(id)
    if (!plan) throw new NotFoundError('Quality Plan')
    const lines = await QualityPlanLine.findAll({ where: { qualityPlanId: id } })
    return { ...plan.toJSON(), lines }
  }

  async updateQualityPlan(id, data) {
    const { lines, ...headerData } = data
    const plan = await QualityPlan.findByPk(id)
    if (!plan) throw new NotFoundError('Quality Plan')
    await plan.update(headerData)
    if (lines) {
      await QualityPlanLine.destroy({ where: { qualityPlanId: id } })
      await QualityPlanLine.bulkCreate(lines.map((l) => ({ ...l, qualityPlanId: id })))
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
      where, offset, limit: parseInt(limit), order: [['date', 'DESC']],
      include: [{ model: InspectionReading, as: 'readings', where: { inspectionType: 'Incoming' }, required: false }],
    })
    return { data: rows, total: count, page: parseInt(page), limit: parseInt(limit) }
  }

  async createIncomingInspection(data) {
    const { lines, ...headerData } = data
    if (lines && lines.length) {
      const plan = await QualityPlan.findByPk(lines[0].qualityPlanId)
      if (!plan) throw new ValidationError('Quality plan not found for the selected lines')
      assertSamplesTested(plan, lines)
      const planLines = await QualityPlanLine.findAll({ where: { qualityPlanId: plan.id } })
      const readings = await saveReadings(headerData.inspectionNo, 'Incoming', lines, { planId: plan.id, planLines })
      headerData.result = readings.some((r) => r.result === 'Fail') ? 'Rejected' : 'Accepted'
    }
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
    if (lines && lines.length) {
      const plan = await QualityPlan.findByPk(lines[0].qualityPlanId)
      if (!plan) throw new ValidationError('Quality plan not found for the selected lines')
      assertSamplesTested(plan, lines)
      const planLines = await QualityPlanLine.findAll({ where: { qualityPlanId: plan.id } })
      const readings = await saveReadings(insp.inspectionNo, 'Incoming', lines, { planId: plan.id, planLines })
      headerData.result = readings.some((r) => r.result === 'Fail') ? 'Rejected' : 'Accepted'
    } else if (lines && !lines.length) {
      await InspectionReading.destroy({ where: { inspectionNo: insp.inspectionNo, inspectionType: 'Incoming' }, force: true })
    }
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
    const { search, routeCardNo, result, page = 1, limit = 50 } = query
    const where = {}
    if (search) {
      where[Op.or] = [
        { inspectionNo: { [Op.iLike]: `%${search}%` } },
        { routeCardNo: { [Op.iLike]: `%${search}%` } },
        { partNumber: { [Op.iLike]: `%${search}%` } },
      ]
    }
    if (routeCardNo) where.routeCardNo = { [Op.iLike]: `%${routeCardNo}%` }
    if (result) where.result = result
    const offset = (page - 1) * limit
    const { rows, count } = await InprocessInspection.findAndCountAll({
      where, offset, limit: parseInt(limit), order: [['date', 'DESC']],
      include: [{ model: InspectionReading, as: 'readings', where: { inspectionType: 'In-process' }, required: false }],
    })
    return { data: rows, total: count, page: parseInt(page), limit: parseInt(limit) }
  }

  async createInprocessInspection(data) {
    const { lines, ...headerData } = data
    if (lines && lines.length) {
      const plan = await QualityPlan.findByPk(lines[0].qualityPlanId)
      const planLines = plan ? await QualityPlanLine.findAll({ where: { qualityPlanId: plan.id } }) : []
      if (!plan) throw new ValidationError('Quality plan not found for the selected lines')
      if (headerData.status === 'Completed') assertReadingsComplete(lines, planLines)
      const readings = await saveReadings(headerData.inspectionNo, "In-process", lines, { planId: plan.id, planLines })
      Object.assign(headerData, derivedHeader(readings, "Final"))
    }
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
    if (lines && lines.length) {
      const plan = await QualityPlan.findByPk(lines[0].qualityPlanId)
      const planLines = plan ? await QualityPlanLine.findAll({ where: { qualityPlanId: plan.id } }) : []
      if (!plan) throw new ValidationError('Quality plan not found for the selected lines')
      if ((headerData.status ?? insp.status) === 'Completed') assertReadingsComplete(lines, planLines)
      const readings = await saveReadings(insp.inspectionNo, "In-process", lines, { planId: plan.id, planLines })
      Object.assign(headerData, derivedHeader(readings, "Final"))
    } else if ((headerData.status ?? insp.status) === 'Completed') {
      await assertStoredReadingsComplete(insp.inspectionNo, 'In-process', insp.qpRef)
    }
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
    if (!qpRef || !lines || !lines.length) return
    const serials = [...new Set(lines.map((l) => l.serialNumber).filter(Boolean))]
    if (!serials.length) return
    const dups = await InspectionReading.findAll({
      where: { serialNumber: { [Op.in]: serials }, inspectionType: 'In-process' },
      include: [{
        model: InprocessInspection, as: 'inprocess',
        where: { qpRef, status: 'Completed', ...(batchNumber ? { batchNumber } : {}) },
        required: true,
      }],
    })
    if (dups.length) {
      const found = [...new Set(dups.map((r) => r.serialNumber))]
      throw new ValidationError(`Serial number(s) ${found.join(', ')} already tested in in-process inspection`)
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
      where, offset, limit: parseInt(limit), order: [['date', 'DESC']],
      include: [{ model: InspectionReading, as: 'readings', where: { inspectionType: 'Final' }, required: false }],
    })
    return { data: rows, total: count, page: parseInt(page), limit: parseInt(limit) }
  }

  async createFinalInspection(data) {
    const { lines, ...headerData } = data
    await this.assertSerialsNotTestedInInprocess(headerData.qpRef, headerData.workOrderBatchNumber || null, lines)
    if (lines && lines.length) {
      const plan = await QualityPlan.findByPk(lines[0].qualityPlanId)
      const planLines = plan ? await QualityPlanLine.findAll({ where: { qualityPlanId: plan.id } }) : []
      if (!plan) throw new ValidationError('Quality plan not found for the selected lines')
      if (headerData.status === 'Completed') assertReadingsComplete(lines, planLines)
      const readings = await saveReadings(headerData.inspectionNo, "Final", lines, { planId: plan.id, planLines })
      Object.assign(headerData, derivedHeader(readings, "Final"))
    }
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
    await this.assertSerialsNotTestedInInprocess(headerData.qpRef || insp.qpRef, headerData.workOrderBatchNumber || insp.workOrderBatchNumber || null, lines)
    if (lines && lines.length) {
      const plan = await QualityPlan.findByPk(lines[0].qualityPlanId)
      const planLines = plan ? await QualityPlanLine.findAll({ where: { qualityPlanId: plan.id } }) : []
      if (!plan) throw new ValidationError('Quality plan not found for the selected lines')
      if ((headerData.status ?? insp.status) === 'Completed') assertReadingsComplete(lines, planLines)
      const readings = await saveReadings(insp.inspectionNo, "Final", lines, { planId: plan.id, planLines })
      Object.assign(headerData, derivedHeader(readings, "Final"))
    } else if ((headerData.status ?? insp.status) === 'Completed') {
      await assertStoredReadingsComplete(insp.inspectionNo, 'Final', insp.qpRef)
    }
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

  /* ─────────── FAI REPORT (header + lines) ─────────── */

  async findAllFAIReports(query) {
    const { search, partNumber, overallStatus, page = 1, limit = 50 } = query
    const where = {}
    if (search) {
      where[Op.or] = [
        { faiNo: { [Op.iLike]: `%${search}%` } },
        { partNumber: { [Op.iLike]: `%${search}%` } },
        { workOrderBatchNumber: { [Op.iLike]: `%${search}%` } },
      ]
    }
    if (partNumber) where.partNumber = { [Op.iLike]: `%${partNumber}%` }
    if (overallStatus) where.overallStatus = overallStatus
    const offset = (page - 1) * limit
    const { rows, count } = await FAIReport.findAndCountAll({ where, offset, limit: parseInt(limit), order: [['date', 'DESC']] })
    return { data: rows, total: count, page: parseInt(page), limit: parseInt(limit) }
  }

  async createFAIReport(data) {
    const { lines, ...headerData } = data
    const report = await FAIReport.create(headerData)
    if (lines && lines.length) {
      await FAILine.bulkCreate(lines.map(l => ({ ...l, faiReportId: report.id })))
    }
    return this.findFAIReportById(report.id)
  }

  async findFAIReportById(id) {
    const report = await FAIReport.findByPk(id)
    if (!report) throw new NotFoundError('FAI Report')
    const lines = await FAILine.findAll({ where: { faiReportId: id } })
    return { ...report.toJSON(), lines }
  }

  async updateFAIReport(id, data) {
    const { lines, ...headerData } = data
    const report = await FAIReport.findByPk(id)
    if (!report) throw new NotFoundError('FAI Report')
    await report.update(headerData)
    if (lines) {
      await FAILine.destroy({ where: { faiReportId: id } })
      await FAILine.bulkCreate(lines.map(l => ({ ...l, faiReportId: id })))
    }
    return this.findFAIReportById(id)
  }

  async deleteFAIReport(id) {
    const report = await FAIReport.findByPk(id)
    if (!report) throw new NotFoundError('FAI Report')
    await FAILine.destroy({ where: { faiReportId: id } })
    await report.destroy()
    return { id }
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
    const { rows, count } = await DimensionReport.findAndCountAll({ where, offset, limit: parseInt(limit), order: [['date', 'DESC']] })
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
    const { rows, count } = await Instrument.findAndCountAll({ where, offset, limit: parseInt(limit), order: [['instrumentName', 'ASC']] })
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
    const { rows, count } = await CalibrationPlan.findAndCountAll({ where, offset, limit: parseInt(limit), order: [['nextDueDate', 'ASC']] })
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

    const [qpCount, faiTotal, faiStatus, faiMonth, incomingTotal, inprocessTotal, finalTotal, dimTotal, instTotal, calCount, calOverdue] = await Promise.all([
      QualityPlan.count({ where: dateWhere }),
      FAIReport.count({ where: dateWhere }),
      FAIReport.findAll({ attributes: ['overallStatus', [sequelize.fn('COUNT', sequelize.col('id')), 'count']], where: dateWhere, group: ['overallStatus'], raw: true }).then((rows) => rows.map((r) => ({ status: r.overallStatus, count: Number(r.count) }))),
      FAIReport.findAll({ attributes: monthGroup('date'), where: dateWhere, group: [sequelize.fn('date_trunc', 'month', sequelize.col('date'))], raw: true }),
      IncomingInspection.count({ where: dateWhere }),
      InprocessInspection.count({ where: dateWhere }),
      FinalInspection.count({ where: dateWhere }),
      DimensionReport.count({ where: dateWhere }),
      Instrument.count({ where: dateWhere }),
      CalibrationPlan.count({ where: dateWhere }),
      CalibrationPlan.count({ where: { ...dateWhere, nextDueDate: { [Op.lt]: new Date().toISOString().slice(0, 10) } } }),
    ])

    return {
      qualityPlans: { total: qpCount },
      faiReports: { total: faiTotal, byStatus: faiStatus, byMonth: faiMonth },
      inspections: { incoming: incomingTotal, inprocess: inprocessTotal, final: finalTotal },
      dimensionReports: { total: dimTotal },
      instruments: { total: instTotal },
      calibrationPlans: { total: calCount, overdue: calOverdue },
    }
  }

  /* ─────────── NCR ─────────── */

  async findAllNCRs(query) {
    const { search, source, status, severity, page = 1, limit = 50 } = query
    const where = {}
    if (search) {
      where[Op.or] = [
        { ncrNo: { [Op.iLike]: `%${search}%` } },
        { partNumber: { [Op.iLike]: `%${search}%` } },
        { description: { [Op.iLike]: `%${search}%` } },
      ]
    }
    if (source) where.source = source
    if (status) where.status = status
    if (severity) where.severity = severity
    const offset = (page - 1) * limit
    const { rows, count } = await NCR.findAndCountAll({ where, offset, limit: parseInt(limit), order: [['reportedDate', 'DESC']] })
    return { data: rows, total: count, page: parseInt(page), limit: parseInt(limit) }
  }

  async nextNCRId() {
    const today = new Date().toISOString().slice(0, 10).replace(/-/g, '')
    const prefix = `NCR-${today}-`
    const last = await NCR.findOne({ where: { ncrNo: { [Op.like]: `${prefix}%` } }, order: [['ncrNo', 'DESC']] })
    let seq = 1
    if (last) {
      const match = last.ncrNo.match(/(\d+)$/)
      if (match) seq = parseInt(match[1], 10) + 1
    }
    return `${prefix}${String(seq).padStart(3, '0')}`
  }

  async createNCR(data) {
    const { ncrNo, ...rest } = data
    const finalNcrNo = ncrNo || await this.nextNCRId()
    const ncr = await NCR.create({ ...rest, ncrNo: finalNcrNo })
    return this.findNCRById(ncr.id)
  }

  async findNCRById(id) {
    const ncr = await NCR.findByPk(id)
    if (!ncr) throw new NotFoundError('NCR')
    return ncr
  }

  async updateNCR(id, data) {
    const ncr = await this.findNCRById(id)
    await ncr.update(data)
    return this.findNCRById(id)
  }

  async deleteNCR(id) {
    const ncr = await this.findNCRById(id)
    await ncr.destroy()
    return { id }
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
      where, offset, limit: parseInt(limit), order: [['raisedDate', 'DESC']],
      include: [{ model: CAPARecord, as: 'capaRecords', required: false }]
    })
    return { data: rows, total: count, page: parseInt(page), limit: parseInt(limit) }
  }

  async nextNCRNumber() {
    const today = new Date().toISOString().slice(0, 10).replace(/-/g, '')
    const prefix = `NCR-${today}-`
    const last = await NonConformanceReport.findOne({ where: { ncNumber: { [Op.like]: `${prefix}%` } }, order: [['ncNumber', 'DESC']] })
    let seq = 1
    if (last) {
      const match = last.ncNumber.match(/(\d+)$/)
      if (match) seq = parseInt(match[1], 10) + 1
    }
    return `${prefix}${String(seq).padStart(3, '0')}`
  }

  async createNonConformanceReport(data, meta) {
    const { ncNumber, ...rest } = data
    const finalNcNumber = ncNumber || await this.nextNCRNumber()
    const ncr = await NonConformanceReport.create({ ...rest, ncNumber: finalNcNumber, raisedDate: rest.raisedDate || new Date().toISOString().slice(0, 10) })
    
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
      include: [{ model: CAPARecord, as: 'capaRecords', required: false }]
    })
    if (!ncr) throw new NotFoundError('NonConformanceReport')
    return ncr
  }

  async updateNonConformanceReport(id, data) {
    const ncr = await this.findNonConformanceReportById(id)
    await ncr.update(data)
    return this.findNonConformanceReportById(id)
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
    const { rows, count } = await CustomerComplaint.findAndCountAll({ where, offset, limit: parseInt(limit), order: [['complaintDate', 'DESC']] })
    return { data: rows, total: count, page: parseInt(page), limit: parseInt(limit) }
  }

  async nextComplaintNumber() {
    const today = new Date().toISOString().slice(0, 10).replace(/-/g, '')
    const prefix = `CC-${today}-`
    const last = await CustomerComplaint.findOne({ where: { complaintNumber: { [Op.like]: `${prefix}%` } }, order: [['complaintNumber', 'DESC']] })
    let seq = 1
    if (last) {
      const match = last.complaintNumber.match(/(\d+)$/)
      if (match) seq = parseInt(match[1], 10) + 1
    }
    return `${prefix}${String(seq).padStart(3, '0')}`
  }

  async createCustomerComplaint(data) {
    const { complaintNumber, ...rest } = data
    const finalComplaintNumber = complaintNumber || await this.nextComplaintNumber()
    const complaint = await CustomerComplaint.create({ ...rest, complaintNumber: finalComplaintNumber })
    return this.findCustomerComplaintById(complaint.id)
  }

  async findCustomerComplaintById(id) {
    const complaint = await CustomerComplaint.findByPk(id)
    if (!complaint) throw new NotFoundError('CustomerComplaint')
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
    if (inspection.result === 'fail' || inspection.result === 'partial') {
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
    if (inspection.result === 'fail' || inspection.result === 'partial') {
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
    if (inspection.result === 'fail' || inspection.result === 'partial') {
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
}

module.exports = { QualityService, qualityService: new QualityService() }
