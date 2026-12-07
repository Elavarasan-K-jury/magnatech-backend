const { Op } = require('sequelize')
const { DesignInputReport, DesignInputReportRow, DesignInputReportAction, DesignPlanReview, DesignPlanReviewRow, DesignPlanReviewAction, DesignOutputDocument, DesignOutputDocumentRow, DesignOutputDocumentAction, sequelize } = require('../models')
const { AppError, NotFoundError, callInternalApi } = require('@aerospace/shared-utils')

const AUTH_SERVICE_URL = process.env.AUTH_SERVICE_URL || 'http://localhost:4001'
const EDITABLE_STATUSES = new Set(['Draft', 'Under Review'])
const PROTECTED_REPORT_FIELDS = new Set([
  'status',
  'preparedBy', 'preparedByUserId', 'preparedByDesignation',
  'submittedBy', 'submittedByUserId', 'submittedAt',
  'reviewedBy', 'reviewedByUserId', 'reviewedByDesignation', 'reviewedByRole', 'reviewedAt', 'reviewComments', 'reviewDate',
  'approvedBy', 'approvedByUserId', 'approvedByDesignation', 'approvedByRole', 'approvedAt', 'approvalComments', 'approvedDate',
  'reopenedBy', 'reopenedByUserId', 'reopenedAt', 'reopenComments',
])
const PROTECTED_PLAN_REVIEW_FIELDS = new Set([...PROTECTED_REPORT_FIELDS].filter((field) => field !== 'reviewDate'))
const PROTECTED_OUTPUT_FIELDS = new Set([
  'status', 'checkedBy',
  'preparedBy', 'preparedByUserId', 'preparedByDesignation',
  'submittedBy', 'submittedByUserId', 'submittedAt',
  'reviewedBy', 'reviewedByUserId', 'reviewedByDesignation', 'reviewedByRole', 'reviewedAt', 'reviewComments', 'reviewDate',
  'approvedBy', 'approvedByUserId', 'approvedByDesignation', 'approvedByRole', 'approvedAt', 'approvalComments', 'approvedDate',
  'reopenedBy', 'reopenedByUserId', 'reopenedAt', 'reopenComments',
])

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
    searchFields: ['reviewNo', 'projectName', 'productNo', 'productName', 'customerName', 'customerPn', 'mtPn', 'revision', 'status'],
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

  buildReportRows(reportId, rows = []) {
    return rows.map((row, index) => ({
      reportId,
      section: row.section,
      slNo: row.slNo || null,
      sortOrder: row.sortOrder ?? index,
      data: row.data || {},
    }))
  }

  today() {
    return new Date().toISOString().slice(0, 10)
  }

  cleanReportPayload(data) {
    const next = normalize(data)
    for (const key of PROTECTED_REPORT_FIELDS) delete next[key]
    return next
  }

  async resolveActor(user) {
    const fallback = {
      id: user?.id || null,
      name: user?.email || null,
      role: user?.roleSlug || null,
      department: null,
      email: user?.email || null,
    }
    if (!user?.id) return fallback
    try {
      const result = await callInternalApi(`${AUTH_SERVICE_URL}/internal/users/${user.id}`)
      const payload = result?.data || {}
      return {
        id: user.id,
        name: payload.name || fallback.name,
        role: payload.role || fallback.role,
        department: payload.department || null,
        email: payload.email || fallback.email,
      }
    } catch {
      return fallback
    }
  }

  isSystemAdmin(user) {
    const permissions = user?.permissions || []
    return permissions.includes('SYSTEM_ADMIN') || permissions.includes('ALL_ACCESS')
  }

  async recordAction(report, action, fromStatus, toStatus, actor, comments, transaction) {
    await DesignInputReportAction.create({
      reportId: report.id,
      action,
      fromStatus,
      toStatus,
      userId: actor.id,
      userName: actor.name,
      userRole: actor.role,
      comments: comments || null,
    }, { transaction })
  }

  async findInputReportById(id, options = {}) {
    const report = await DesignInputReport.findByPk(id, { transaction: options.transaction })
    if (!report) throw new NotFoundError('Design Input Report')
    const [rows, actions] = await Promise.all([
      DesignInputReportRow.findAll({
        where: { reportId: id },
        order: [['sortOrder', 'ASC'], ['createdAt', 'ASC']],
        transaction: options.transaction,
      }),
      DesignInputReportAction.findAll({
        where: { reportId: id },
        order: [['createdAt', 'ASC'], ['id', 'ASC']],
        transaction: options.transaction,
      }),
    ])
    return { ...report.toJSON(), rows, actions }
  }

  async createInputReport(data, user) {
    const { rows, ...rest } = data
    const actor = await this.resolveActor(user)
    const payload = this.cleanReportPayload(rest)
    payload.status = 'Draft'
    payload.preparedBy = actor.name
    payload.preparedByUserId = actor.id
    payload.preparedByDesignation = actor.role || actor.department || actor.email
    await this.ensureUnique('inputReport', payload)
    const reportId = await sequelize.transaction(async (transaction) => {
      const report = await DesignInputReport.create(payload, { transaction })
      if (Array.isArray(rows) && rows.length > 0) {
        await DesignInputReportRow.bulkCreate(this.buildReportRows(report.id, rows), { transaction })
      }
      return report.id
    })
    return this.findInputReportById(reportId)
  }

  async updateInputReport(id, data, user) {
    const record = await DesignInputReport.findByPk(id)
    if (!record) throw new NotFoundError('Design Input Report')
    if (!EDITABLE_STATUSES.has(record.status)) {
      throw new AppError(409, 'Report can only be edited before review is accepted')
    }
    if (record.preparedByUserId && record.preparedByUserId !== user?.id) {
      throw new AppError(403, 'Only the preparer can edit this report')
    }
    const { rows, ...rest } = data
    const payload = this.cleanReportPayload(rest)
    await this.ensureUnique('inputReport', payload, id)
    await sequelize.transaction(async (transaction) => {
      await record.update(payload, { transaction })
      if (Array.isArray(rows)) {
        await DesignInputReportRow.destroy({ where: { reportId: id }, transaction })
        if (rows.length > 0) {
          await DesignInputReportRow.bulkCreate(this.buildReportRows(id, rows), { transaction })
        }
      }
    })
    return this.findInputReportById(id)
  }

  async submitInputReport(id, user) {
    const record = await DesignInputReport.findByPk(id)
    if (!record) throw new NotFoundError('Design Input Report')
    const actor = await this.resolveActor(user)
    if (!record.preparedByUserId || record.preparedByUserId !== actor.id) {
      throw new AppError(403, 'Only the preparer can submit this report')
    }
    if (!EDITABLE_STATUSES.has(record.status)) {
      throw new AppError(409, 'Report cannot be submitted in its current status')
    }
    const fromStatus = record.status
    const action = fromStatus === 'Under Review' ? 'resubmitted' : 'submitted'
    await sequelize.transaction(async (transaction) => {
      await record.update({
        status: 'Under Review',
        submittedBy: actor.name,
        submittedByUserId: actor.id,
        submittedAt: new Date(),
        reviewedBy: null,
        reviewedByUserId: null,
        reviewedByDesignation: null,
        reviewedByRole: null,
        reviewedAt: null,
        reviewComments: null,
        reviewDate: null,
        approvedBy: null,
        approvedByUserId: null,
        approvedByDesignation: null,
        approvedByRole: null,
        approvedAt: null,
        approvalComments: null,
        approvedDate: null,
      }, { transaction })
      await this.recordAction(record, action, fromStatus, 'Under Review', actor, null, transaction)
    })
    return this.findInputReportById(id)
  }

  async reviewInputReport(id, user, comments) {
    const record = await DesignInputReport.findByPk(id)
    if (!record) throw new NotFoundError('Design Input Report')
    if (record.status !== 'Under Review') {
      throw new AppError(409, 'Report is not pending review')
    }
    const actor = await this.resolveActor(user)
    const isAdmin = this.isSystemAdmin(user)
    if (!isAdmin && record.preparedByUserId && record.preparedByUserId === actor.id) {
      throw new AppError(403, 'The preparer cannot review their own report')
    }
    await sequelize.transaction(async (transaction) => {
      await record.update({
        status: 'Pending Approval',
        reviewedBy: actor.name,
        reviewedByUserId: actor.id,
        reviewedByDesignation: actor.role || actor.department || actor.email,
        reviewedByRole: actor.role,
        reviewedAt: new Date(),
        reviewComments: comments || null,
        reviewDate: this.today(),
        approvedBy: null,
        approvedByUserId: null,
        approvedByDesignation: null,
        approvedByRole: null,
        approvedAt: null,
        approvalComments: null,
        approvedDate: null,
      }, { transaction })
      await this.recordAction(record, 'reviewed', 'Under Review', 'Pending Approval', actor, comments, transaction)
    })
    return this.findInputReportById(id)
  }

  async approveInputReport(id, user, comments) {
    const record = await DesignInputReport.findByPk(id)
    if (!record) throw new NotFoundError('Design Input Report')
    if (record.status !== 'Pending Approval') {
      throw new AppError(409, 'Report is not pending approval')
    }
    const actor = await this.resolveActor(user)
    const isAdmin = this.isSystemAdmin(user)
    if (!isAdmin && record.preparedByUserId && record.preparedByUserId === actor.id) {
      throw new AppError(403, 'The preparer cannot approve their own report')
    }
    if (!isAdmin && record.reviewedByUserId && record.reviewedByUserId === actor.id) {
      throw new AppError(403, 'The reviewer cannot approve the same report')
    }
    await sequelize.transaction(async (transaction) => {
      await record.update({
        status: 'Approved',
        approvedBy: actor.name,
        approvedByUserId: actor.id,
        approvedByDesignation: actor.role || actor.department || actor.email,
        approvedByRole: actor.role,
        approvedAt: new Date(),
        approvalComments: comments || null,
        approvedDate: this.today(),
      }, { transaction })
      await this.recordAction(record, 'approved', 'Pending Approval', 'Approved', actor, comments, transaction)
    })
    return this.findInputReportById(id)
  }

  async reopenInputReport(id, user, comments) {
    const record = await DesignInputReport.findByPk(id)
    if (!record) throw new NotFoundError('Design Input Report')
    if (!this.isSystemAdmin(user)) {
      throw new AppError(403, 'Only a system administrator can reopen this report')
    }
    if (!['Pending Approval', 'Approved'].includes(record.status)) {
      throw new AppError(409, 'Report can only be reopened after review is accepted')
    }
    const actor = await this.resolveActor(user)
    const fromStatus = record.status
    await sequelize.transaction(async (transaction) => {
      await record.update({
        status: 'Draft',
        reviewedBy: null,
        reviewedByUserId: null,
        reviewedByDesignation: null,
        reviewedByRole: null,
        reviewedAt: null,
        reviewComments: null,
        reviewDate: null,
        approvedBy: null,
        approvedByUserId: null,
        approvedByDesignation: null,
        approvedByRole: null,
        approvedAt: null,
        approvalComments: null,
        approvedDate: null,
        reopenedBy: actor.name,
        reopenedByUserId: actor.id,
        reopenedAt: new Date(),
        reopenComments: comments || null,
      }, { transaction })
      await this.recordAction(record, 'reopened', fromStatus, 'Draft', actor, comments, transaction)
    })
    return this.findInputReportById(id)
  }

  async deleteInputReport(id) {
    const record = await DesignInputReport.findByPk(id)
    if (!record) throw new NotFoundError('Design Input Report')
    await sequelize.transaction(async (transaction) => {
      await DesignInputReportAction.destroy({ where: { reportId: id }, transaction })
      await DesignInputReportRow.destroy({ where: { reportId: id }, transaction })
      await record.destroy({ transaction })
    })
    return { id }
  }

  buildPlanReviewRows(reviewId, rows = []) {
    return rows.map((row, index) => ({
      reviewId,
      section: row.section,
      slNo: row.slNo || null,
      sortOrder: row.sortOrder ?? index,
      data: row.data || {},
    }))
  }

  cleanPlanReviewPayload(data) {
    const next = normalize(data)
    for (const key of PROTECTED_PLAN_REVIEW_FIELDS) delete next[key]
    return next
  }

  async recordPlanReviewAction(review, action, fromStatus, toStatus, actor, comments, transaction) {
    await DesignPlanReviewAction.create({
      reviewId: review.id,
      action,
      fromStatus,
      toStatus,
      userId: actor.id,
      userName: actor.name,
      userRole: actor.role,
      comments: comments || null,
    }, { transaction })
  }

  async findPlanReviewById(id, options = {}) {
    const review = await DesignPlanReview.findByPk(id, { transaction: options.transaction })
    if (!review) throw new NotFoundError('Design Plan Review')
    const [rows, actions] = await Promise.all([
      DesignPlanReviewRow.findAll({
        where: { reviewId: id },
        order: [['sortOrder', 'ASC'], ['createdAt', 'ASC']],
        transaction: options.transaction,
      }),
      DesignPlanReviewAction.findAll({
        where: { reviewId: id },
        order: [['createdAt', 'ASC'], ['id', 'ASC']],
        transaction: options.transaction,
      }),
    ])
    return { ...review.toJSON(), rows, actions }
  }

  async createPlanReview(data, user) {
    const { rows, ...rest } = data
    const actor = await this.resolveActor(user)
    const payload = this.cleanPlanReviewPayload(rest)
    payload.status = 'Draft'
    payload.preparedBy = actor.name
    payload.preparedByUserId = actor.id
    payload.preparedByDesignation = actor.role || actor.department || actor.email
    await this.ensureUnique('planReview', payload)
    const reviewId = await sequelize.transaction(async (transaction) => {
      const review = await DesignPlanReview.create(payload, { transaction })
      if (Array.isArray(rows) && rows.length > 0) {
        await DesignPlanReviewRow.bulkCreate(this.buildPlanReviewRows(review.id, rows), { transaction })
      }
      return review.id
    })
    return this.findPlanReviewById(reviewId)
  }

  async updatePlanReview(id, data, user) {
    const record = await DesignPlanReview.findByPk(id)
    if (!record) throw new NotFoundError('Design Plan Review')
    if (!EDITABLE_STATUSES.has(record.status)) {
      throw new AppError(409, 'Plan review can only be edited before review is accepted')
    }
    if (record.preparedByUserId && record.preparedByUserId !== user?.id) {
      throw new AppError(403, 'Only the preparer can edit this plan review')
    }
    const { rows, ...rest } = data
    const payload = this.cleanPlanReviewPayload(rest)
    await this.ensureUnique('planReview', payload, id)
    await sequelize.transaction(async (transaction) => {
      await record.update(payload, { transaction })
      if (Array.isArray(rows)) {
        await DesignPlanReviewRow.destroy({ where: { reviewId: id }, transaction })
        if (rows.length > 0) {
          await DesignPlanReviewRow.bulkCreate(this.buildPlanReviewRows(id, rows), { transaction })
        }
      }
    })
    return this.findPlanReviewById(id)
  }

  async submitPlanReview(id, user) {
    const record = await DesignPlanReview.findByPk(id)
    if (!record) throw new NotFoundError('Design Plan Review')
    const actor = await this.resolveActor(user)
    if (!record.preparedByUserId || record.preparedByUserId !== actor.id) {
      throw new AppError(403, 'Only the preparer can submit this plan review')
    }
    if (!EDITABLE_STATUSES.has(record.status)) {
      throw new AppError(409, 'Plan review cannot be submitted in its current status')
    }
    const fromStatus = record.status
    const action = fromStatus === 'Under Review' ? 'resubmitted' : 'submitted'
    await sequelize.transaction(async (transaction) => {
      await record.update({
        status: 'Under Review',
        submittedBy: actor.name,
        submittedByUserId: actor.id,
        submittedAt: new Date(),
        reviewedBy: null,
        reviewedByUserId: null,
        reviewedByDesignation: null,
        reviewedByRole: null,
        reviewedAt: null,
        reviewComments: null,
        approvedBy: null,
        approvedByUserId: null,
        approvedByDesignation: null,
        approvedByRole: null,
        approvedAt: null,
        approvalComments: null,
        approvedDate: null,
      }, { transaction })
      await this.recordPlanReviewAction(record, action, fromStatus, 'Under Review', actor, null, transaction)
    })
    return this.findPlanReviewById(id)
  }

  async reviewPlanReview(id, user, comments, reviewDate) {
    const record = await DesignPlanReview.findByPk(id)
    if (!record) throw new NotFoundError('Design Plan Review')
    if (record.status !== 'Under Review') {
      throw new AppError(409, 'Plan review is not pending review')
    }
    const actor = await this.resolveActor(user)
    const isAdmin = this.isSystemAdmin(user)
    if (!isAdmin && record.preparedByUserId && record.preparedByUserId === actor.id) {
      throw new AppError(403, 'The preparer cannot review their own plan review')
    }
    await sequelize.transaction(async (transaction) => {
      await record.update({
        status: 'Pending Approval',
        reviewedBy: actor.name,
        reviewedByUserId: actor.id,
        reviewedByDesignation: actor.role || actor.department || actor.email,
        reviewedByRole: actor.role,
        reviewedAt: new Date(),
        reviewComments: comments || null,
        reviewDate: reviewDate || this.today(),
        approvedBy: null,
        approvedByUserId: null,
        approvedByDesignation: null,
        approvedByRole: null,
        approvedAt: null,
        approvalComments: null,
        approvedDate: null,
      }, { transaction })
      await this.recordPlanReviewAction(record, 'reviewed', 'Under Review', 'Pending Approval', actor, comments, transaction)
    })
    return this.findPlanReviewById(id)
  }

  async approvePlanReview(id, user, comments, approvedDate) {
    const record = await DesignPlanReview.findByPk(id)
    if (!record) throw new NotFoundError('Design Plan Review')
    if (record.status !== 'Pending Approval') {
      throw new AppError(409, 'Plan review is not pending approval')
    }
    const actor = await this.resolveActor(user)
    const isAdmin = this.isSystemAdmin(user)
    if (!isAdmin && record.preparedByUserId && record.preparedByUserId === actor.id) {
      throw new AppError(403, 'The preparer cannot approve their own plan review')
    }
    if (!isAdmin && record.reviewedByUserId && record.reviewedByUserId === actor.id) {
      throw new AppError(403, 'The reviewer cannot approve the same plan review')
    }
    await sequelize.transaction(async (transaction) => {
      await record.update({
        status: 'Approved',
        approvedBy: actor.name,
        approvedByUserId: actor.id,
        approvedByDesignation: actor.role || actor.department || actor.email,
        approvedByRole: actor.role,
        approvedAt: new Date(),
        approvalComments: comments || null,
        approvedDate: approvedDate || this.today(),
      }, { transaction })
      await this.recordPlanReviewAction(record, 'approved', 'Pending Approval', 'Approved', actor, comments, transaction)
    })
    return this.findPlanReviewById(id)
  }

  async reopenPlanReview(id, user, comments) {
    const record = await DesignPlanReview.findByPk(id)
    if (!record) throw new NotFoundError('Design Plan Review')
    if (!this.isSystemAdmin(user)) {
      throw new AppError(403, 'Only a system administrator can reopen this plan review')
    }
    if (!['Pending Approval', 'Approved'].includes(record.status)) {
      throw new AppError(409, 'Plan review can only be reopened after review is accepted')
    }
    const actor = await this.resolveActor(user)
    const fromStatus = record.status
    await sequelize.transaction(async (transaction) => {
      await record.update({
        status: 'Draft',
        reviewedBy: null,
        reviewedByUserId: null,
        reviewedByDesignation: null,
        reviewedByRole: null,
        reviewedAt: null,
        reviewComments: null,
        approvedBy: null,
        approvedByUserId: null,
        approvedByDesignation: null,
        approvedByRole: null,
        approvedAt: null,
        approvalComments: null,
        approvedDate: null,
        reopenedBy: actor.name,
        reopenedByUserId: actor.id,
        reopenedAt: new Date(),
        reopenComments: comments || null,
      }, { transaction })
      await this.recordPlanReviewAction(record, 'reopened', fromStatus, 'Draft', actor, comments, transaction)
    })
    return this.findPlanReviewById(id)
  }

  async deletePlanReview(id) {
    const record = await DesignPlanReview.findByPk(id)
    if (!record) throw new NotFoundError('Design Plan Review')
    await sequelize.transaction(async (transaction) => {
      await DesignPlanReviewAction.destroy({ where: { reviewId: id }, transaction })
      await DesignPlanReviewRow.destroy({ where: { reviewId: id }, transaction })
      await record.destroy({ transaction })
    })
    return { id }
  }

  buildOutputRows(documentId, rows = []) {
    return rows.map((row, index) => ({
      documentId,
      slNo: row.slNo || String(index + 1),
      sortOrder: row.sortOrder ?? index,
      moduleKey: row.moduleKey || null,
      documentTitle: row.documentTitle,
      documentNo: row.documentNo || null,
      revision: row.revision || null,
      documentDate: row.documentDate || null,
      remarks: row.remarks || null,
    }))
  }

  cleanOutputPayload(data) {
    const next = normalize(data)
    for (const key of PROTECTED_OUTPUT_FIELDS) delete next[key]
    return next
  }

  async ensureOutputUnique(data, excludeId) {
    const value = data.documentNo
    if (!value) return
    const where = { documentNo: value }
    where.projectId = data.projectId || null
    if (excludeId) where.id = { [Op.ne]: excludeId }
    const existing = await DesignOutputDocument.findOne({ where })
    if (existing) throw new AppError(409, 'An output document list already exists for this document number and project')
  }

  async recordOutputAction(document, action, fromStatus, toStatus, actor, comments, transaction) {
    await DesignOutputDocumentAction.create({
      documentId: document.id,
      action,
      fromStatus,
      toStatus,
      userId: actor.id,
      userName: actor.name,
      userRole: actor.role,
      comments: comments || null,
    }, { transaction })
  }

  async findOutputDocumentById(id, options = {}) {
    const document = await DesignOutputDocument.findByPk(id, { transaction: options.transaction })
    if (!document) throw new NotFoundError('Design Output Document List')
    const [rows, actions] = await Promise.all([
      DesignOutputDocumentRow.findAll({
        where: { documentId: id },
        order: [['sortOrder', 'ASC'], ['createdAt', 'ASC']],
        transaction: options.transaction,
      }),
      DesignOutputDocumentAction.findAll({
        where: { documentId: id },
        order: [['createdAt', 'ASC'], ['id', 'ASC']],
        transaction: options.transaction,
      }),
    ])
    return { ...document.toJSON(), rows, actions }
  }

  async createOutputDocument(data, user) {
    const { rows, ...rest } = data
    const actor = await this.resolveActor(user)
    const payload = this.cleanOutputPayload(rest)
    payload.status = 'Draft'
    payload.preparedBy = actor.name
    payload.preparedByUserId = actor.id
    payload.preparedByDesignation = actor.role || actor.department || actor.email
    await this.ensureOutputUnique(payload)
    const documentId = await sequelize.transaction(async (transaction) => {
      const document = await DesignOutputDocument.create(payload, { transaction })
      if (Array.isArray(rows) && rows.length > 0) {
        await DesignOutputDocumentRow.bulkCreate(this.buildOutputRows(document.id, rows), { transaction })
      }
      return document.id
    })
    return this.findOutputDocumentById(documentId)
  }

  async updateOutputDocument(id, data, user) {
    const record = await DesignOutputDocument.findByPk(id)
    if (!record) throw new NotFoundError('Design Output Document List')
    if (!EDITABLE_STATUSES.has(record.status)) {
      throw new AppError(409, 'Output document list can only be edited before review is accepted')
    }
    if (record.preparedByUserId && record.preparedByUserId !== user?.id) {
      throw new AppError(403, 'Only the preparer can edit this output document list')
    }
    const { rows, ...rest } = data
    const payload = this.cleanOutputPayload(rest)
    await sequelize.transaction(async (transaction) => {
      await record.update(payload, { transaction })
      if (Array.isArray(rows)) {
        await DesignOutputDocumentRow.destroy({ where: { documentId: id }, transaction })
        if (rows.length > 0) {
          await DesignOutputDocumentRow.bulkCreate(this.buildOutputRows(id, rows), { transaction })
        }
      }
    })
    return this.findOutputDocumentById(id)
  }

  async submitOutputDocument(id, user) {
    const record = await DesignOutputDocument.findByPk(id)
    if (!record) throw new NotFoundError('Design Output Document List')
    const actor = await this.resolveActor(user)
    if (!record.preparedByUserId || record.preparedByUserId !== actor.id) {
      throw new AppError(403, 'Only the preparer can submit this output document list')
    }
    if (!EDITABLE_STATUSES.has(record.status)) {
      throw new AppError(409, 'Output document list cannot be submitted in its current status')
    }
    const fromStatus = record.status
    const action = fromStatus === 'Under Review' ? 'resubmitted' : 'submitted'
    await sequelize.transaction(async (transaction) => {
      await record.update({
        status: 'Under Review',
        submittedBy: actor.name,
        submittedByUserId: actor.id,
        submittedAt: new Date(),
        checkedBy: null,
        reviewedBy: null,
        reviewedByUserId: null,
        reviewedByDesignation: null,
        reviewedByRole: null,
        reviewedAt: null,
        reviewComments: null,
        reviewDate: null,
        approvedBy: null,
        approvedByUserId: null,
        approvedByDesignation: null,
        approvedByRole: null,
        approvedAt: null,
        approvalComments: null,
        approvedDate: null,
      }, { transaction })
      await this.recordOutputAction(record, action, fromStatus, 'Under Review', actor, null, transaction)
    })
    return this.findOutputDocumentById(id)
  }

  async reviewOutputDocument(id, user, comments) {
    const record = await DesignOutputDocument.findByPk(id)
    if (!record) throw new NotFoundError('Design Output Document List')
    if (record.status !== 'Under Review') {
      throw new AppError(409, 'Output document list is not pending review')
    }
    const actor = await this.resolveActor(user)
    const isAdmin = this.isSystemAdmin(user)
    if (!isAdmin && record.preparedByUserId && record.preparedByUserId === actor.id) {
      throw new AppError(403, 'The preparer cannot review their own output document list')
    }
    await sequelize.transaction(async (transaction) => {
      await record.update({
        status: 'Pending Approval',
        checkedBy: actor.name,
        reviewedBy: actor.name,
        reviewedByUserId: actor.id,
        reviewedByDesignation: actor.role || actor.department || actor.email,
        reviewedByRole: actor.role,
        reviewedAt: new Date(),
        reviewComments: comments || null,
        reviewDate: this.today(),
        approvedBy: null,
        approvedByUserId: null,
        approvedByDesignation: null,
        approvedByRole: null,
        approvedAt: null,
        approvalComments: null,
        approvedDate: null,
      }, { transaction })
      await this.recordOutputAction(record, 'reviewed', 'Under Review', 'Pending Approval', actor, comments, transaction)
    })
    return this.findOutputDocumentById(id)
  }

  async approveOutputDocument(id, user, comments) {
    const record = await DesignOutputDocument.findByPk(id)
    if (!record) throw new NotFoundError('Design Output Document List')
    if (record.status !== 'Pending Approval') {
      throw new AppError(409, 'Output document list is not pending approval')
    }
    const actor = await this.resolveActor(user)
    const isAdmin = this.isSystemAdmin(user)
    if (!isAdmin && record.preparedByUserId && record.preparedByUserId === actor.id) {
      throw new AppError(403, 'The preparer cannot approve their own output document list')
    }
    if (!isAdmin && record.reviewedByUserId && record.reviewedByUserId === actor.id) {
      throw new AppError(403, 'The reviewer cannot approve the same output document list')
    }
    await sequelize.transaction(async (transaction) => {
      await record.update({
        status: 'Approved',
        approvedBy: actor.name,
        approvedByUserId: actor.id,
        approvedByDesignation: actor.role || actor.department || actor.email,
        approvedByRole: actor.role,
        approvedAt: new Date(),
        approvalComments: comments || null,
        approvedDate: this.today(),
      }, { transaction })
      await this.recordOutputAction(record, 'approved', 'Pending Approval', 'Approved', actor, comments, transaction)
    })
    return this.findOutputDocumentById(id)
  }

  async reopenOutputDocument(id, user, comments) {
    const record = await DesignOutputDocument.findByPk(id)
    if (!record) throw new NotFoundError('Design Output Document List')
    if (!this.isSystemAdmin(user)) {
      throw new AppError(403, 'Only a system administrator can reopen this output document list')
    }
    if (!['Pending Approval', 'Approved'].includes(record.status)) {
      throw new AppError(409, 'Output document list can only be reopened after review is accepted')
    }
    const actor = await this.resolveActor(user)
    const fromStatus = record.status
    await sequelize.transaction(async (transaction) => {
      await record.update({
        status: 'Draft',
        checkedBy: null,
        reviewedBy: null,
        reviewedByUserId: null,
        reviewedByDesignation: null,
        reviewedByRole: null,
        reviewedAt: null,
        reviewComments: null,
        reviewDate: null,
        approvedBy: null,
        approvedByUserId: null,
        approvedByDesignation: null,
        approvedByRole: null,
        approvedAt: null,
        approvalComments: null,
        approvedDate: null,
        reopenedBy: actor.name,
        reopenedByUserId: actor.id,
        reopenedAt: new Date(),
        reopenComments: comments || null,
      }, { transaction })
      await this.recordOutputAction(record, 'reopened', fromStatus, 'Draft', actor, comments, transaction)
    })
    return this.findOutputDocumentById(id)
  }

  async deleteOutputDocument(id) {
    const record = await DesignOutputDocument.findByPk(id)
    if (!record) throw new NotFoundError('Design Output Document List')
    await sequelize.transaction(async (transaction) => {
      await DesignOutputDocumentAction.destroy({ where: { documentId: id }, transaction })
      await DesignOutputDocumentRow.destroy({ where: { documentId: id }, transaction })
      await record.destroy({ transaction })
    })
    return { id }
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
