const { Op } = require('sequelize')
const { DesignInputReport, DesignPlanReview, DesignOutputDocument } = require('../models')
const { AppError, NotFoundError } = require('@aerospace/shared-utils')

const RESOURCES = {
  inputReport: {
    label: 'Design Input Report',
    model: DesignInputReport,
    uniqueField: 'reportNo',
    searchFields: ['reportNo', 'projectName', 'productNo', 'productName', 'customerName', 'requirementTitle', 'designStage', 'inputSource', 'status'],
  },
  planReview: {
    label: 'Design Plan Review',
    model: DesignPlanReview,
    uniqueField: 'reviewNo',
    searchFields: ['reviewNo', 'planReference', 'projectName', 'productNo', 'productName', 'designStage', 'participants', 'status'],
  },
  outputDocument: {
    label: 'Design Output Document',
    model: DesignOutputDocument,
    uniqueField: 'documentNo',
    searchFields: ['documentNo', 'documentTitle', 'documentType', 'projectName', 'productNo', 'productName', 'revision', 'status'],
  },
}

function normalize(data) {
  const next = { ...data }
  for (const [key, value] of Object.entries(next)) {
    if (value === '') next[key] = null
  }
  return next
}

class DesignService {
  config(kind) {
    const config = RESOURCES[kind]
    if (!config) throw new AppError(400, 'Unknown design resource')
    return config
  }

  async ensureUnique(kind, data, excludeId) {
    const { model, uniqueField, label } = this.config(kind)
    const value = data[uniqueField]
    if (!value) return
    const where = { [uniqueField]: value }
    if (excludeId) where.id = { [Op.ne]: excludeId }
    const existing = await model.findOne({ where })
    if (existing) throw new AppError(409, `${label} number already exists`)
  }

  async findAll(kind, query = {}) {
    const { model, searchFields } = this.config(kind)
    const { search, status, page = 1, limit = 50 } = query
    const where = {}
    if (search) {
      where[Op.or] = searchFields.map((field) => ({ [field]: { [Op.iLike]: `%${search}%` } }))
    }
    if (status) where.status = status
    const parsedPage = Math.max(1, parseInt(page, 10) || 1)
    const parsedLimit = Math.min(500, Math.max(1, parseInt(limit, 10) || 50))
    const offset = (parsedPage - 1) * parsedLimit
    const { rows, count } = await model.findAndCountAll({
      where,
      offset,
      limit: parsedLimit,
      order: [['createdAt', 'DESC'], ['id', 'DESC']],
    })
    return { data: rows, total: count, page: parsedPage, limit: parsedLimit }
  }

  async findById(kind, id) {
    const { model, label } = this.config(kind)
    const record = await model.findByPk(id)
    if (!record) throw new NotFoundError(label)
    return record
  }

  async create(kind, data) {
    const { model } = this.config(kind)
    const payload = normalize(data)
    await this.ensureUnique(kind, payload)
    return model.create(payload)
  }

  async update(kind, id, data) {
    const record = await this.findById(kind, id)
    const payload = normalize(data)
    await this.ensureUnique(kind, payload, id)
    await record.update(payload)
    return record
  }

  async delete(kind, id) {
    const record = await this.findById(kind, id)
    await record.destroy()
    return { id }
  }
}

const designService = new DesignService()

module.exports = { DesignService, designService }
