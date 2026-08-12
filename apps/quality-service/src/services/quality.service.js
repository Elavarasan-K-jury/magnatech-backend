const { Op } = require('sequelize')
const { sequelize, QualityPlan, IncomingInspection, InprocessInspection, FinalInspection, FAIReport, FAILine, DimensionReport, DimensionLine, Instrument, CalibrationPlan } = require('../models')
const { AppError, NotFoundError } = require('@aerospace/shared-utils')

class QualityService {

  /* ─────────── QUALITY PLAN ─────────── */

  async findAllQualityPlans(query) {
    const { search, inspectionStage, productPartNo, page = 1, limit = 50 } = query
    const where = {}
    if (search) {
      where[Op.or] = [
        { planId: { [Op.iLike]: `%${search}%` } },
        { productPartNo: { [Op.iLike]: `%${search}%` } },
        { characteristic: { [Op.iLike]: `%${search}%` } },
      ]
    }
    if (inspectionStage) where.inspectionStage = inspectionStage
    if (productPartNo) where.productPartNo = { [Op.iLike]: `%${productPartNo}%` }
    const offset = (page - 1) * limit
    const { rows, count } = await QualityPlan.findAndCountAll({ where, offset, limit: parseInt(limit), order: [['planId', 'ASC']] })
    return { data: rows, total: count, page: parseInt(page), limit: parseInt(limit) }
  }

  async createQualityPlan(data) {
    return QualityPlan.create(data)
  }

  async findQualityPlanById(id) {
    const plan = await QualityPlan.findByPk(id)
    if (!plan) throw new NotFoundError('Quality Plan')
    return plan
  }

  async updateQualityPlan(id, data) {
    const plan = await this.findQualityPlanById(id)
    await plan.update(data)
    return plan
  }

  async deleteQualityPlan(id) {
    const plan = await this.findQualityPlanById(id)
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
    const { rows, count } = await IncomingInspection.findAndCountAll({ where, offset, limit: parseInt(limit), order: [['date', 'DESC']] })
    return { data: rows, total: count, page: parseInt(page), limit: parseInt(limit) }
  }

  async createIncomingInspection(data) {
    return IncomingInspection.create(data)
  }

  async findIncomingInspectionById(id) {
    const insp = await IncomingInspection.findByPk(id)
    if (!insp) throw new NotFoundError('Incoming Inspection')
    return insp
  }

  async updateIncomingInspection(id, data) {
    const insp = await this.findIncomingInspectionById(id)
    await insp.update(data)
    return insp
  }

  async deleteIncomingInspection(id) {
    const insp = await this.findIncomingInspectionById(id)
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
    const { rows, count } = await InprocessInspection.findAndCountAll({ where, offset, limit: parseInt(limit), order: [['date', 'DESC']] })
    return { data: rows, total: count, page: parseInt(page), limit: parseInt(limit) }
  }

  async createInprocessInspection(data) {
    return InprocessInspection.create(data)
  }

  async findInprocessInspectionById(id) {
    const insp = await InprocessInspection.findByPk(id)
    if (!insp) throw new NotFoundError('Inprocess Inspection')
    return insp
  }

  async updateInprocessInspection(id, data) {
    const insp = await this.findInprocessInspectionById(id)
    await insp.update(data)
    return insp
  }

  async deleteInprocessInspection(id) {
    const insp = await this.findInprocessInspectionById(id)
    await insp.destroy()
    return { id }
  }

  /* ─────────── FINAL INSPECTION ─────────── */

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
    const { rows, count } = await FinalInspection.findAndCountAll({ where, offset, limit: parseInt(limit), order: [['date', 'DESC']] })
    return { data: rows, total: count, page: parseInt(page), limit: parseInt(limit) }
  }

  async createFinalInspection(data) {
    return FinalInspection.create(data)
  }

  async findFinalInspectionById(id) {
    const insp = await FinalInspection.findByPk(id)
    if (!insp) throw new NotFoundError('Final Inspection')
    return insp
  }

  async updateFinalInspection(id, data) {
    const insp = await this.findFinalInspectionById(id)
    await insp.update(data)
    return insp
  }

  async deleteFinalInspection(id) {
    const insp = await this.findFinalInspectionById(id)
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
    const { search, type, calibrationStatus, page = 1, limit = 50 } = query
    const where = {}
    if (search) {
      where[Op.or] = [
        { instrumentId: { [Op.iLike]: `%${search}%` } },
        { instrumentName: { [Op.iLike]: `%${search}%` } },
        { makeModel: { [Op.iLike]: `%${search}%` } },
      ]
    }
    if (type) where.type = type
    if (calibrationStatus) where.calibrationStatus = calibrationStatus
    const offset = (page - 1) * limit
    const { rows, count } = await Instrument.findAndCountAll({ where, offset, limit: parseInt(limit), order: [['instrumentName', 'ASC']] })
    return { data: rows, total: count, page: parseInt(page), limit: parseInt(limit) }
  }

  async createInstrument(data) {
    return Instrument.create(data)
  }

  async findInstrumentById(id) {
    const inst = await Instrument.findByPk(id)
    if (!inst) throw new NotFoundError('Instrument')
    return inst
  }

  async updateInstrument(id, data) {
    const inst = await this.findInstrumentById(id)
    await inst.update(data)
    return inst
  }

  async deleteInstrument(id) {
    const inst = await this.findInstrumentById(id)
    await inst.destroy()
    return { id }
  }

  /* ─────────── CALIBRATION PLAN ─────────── */

  async findAllCalibrationPlans(query) {
    const { search, instrumentName, status, page = 1, limit = 50 } = query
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
    return CalibrationPlan.create(data)
  }

  async findCalibrationPlanById(id) {
    const plan = await CalibrationPlan.findByPk(id)
    if (!plan) throw new NotFoundError('Calibration Plan')
    return plan
  }

  async updateCalibrationPlan(id, data) {
    const plan = await this.findCalibrationPlanById(id)
    await plan.update(data)
    return plan
  }

  async deleteCalibrationPlan(id) {
    const plan = await this.findCalibrationPlanById(id)
    await plan.destroy()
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
      CalibrationPlan.count({ where: { ...dateWhere, status: { [Op.in]: ['Overdue', 'overdue'] } } }),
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
}

module.exports = { QualityService, qualityService: new QualityService() }
