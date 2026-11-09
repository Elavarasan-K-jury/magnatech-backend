const { Op } = require('sequelize')
const { sequelize, Product, Part, BOM, EngineeringChangeNote, EngineeringChangeAction, ProcessDetail, ProcessMachineMapping } = require('../models')
const { AppError, NotFoundError, emitEvent, callInternalApi, notifyInApp } = require('@aerospace/shared-utils')

const AUTH_SERVICE_URL = process.env.AUTH_SERVICE_URL || 'http://localhost:4001'

const isAdminUser = (user) =>
  user?.roleSlug === 'system-admin' ||
  (user?.permissions || []).includes('SYSTEM_ADMIN') ||
  (user?.permissions || []).includes('ALL_ACCESS')

class EngineeringService {

  /* ─────────── PRODUCT ─────────── */

  async findAllProducts(query) {
    const { search, page = 1, limit = 50 } = query
    const where = {}
    if (search) {
      where[Op.or] = [
        { productNo: { [Op.iLike]: `%${search}%` } },
        { name: { [Op.iLike]: `%${search}%` } },
        { drawingNo: { [Op.iLike]: `%${search}%` } },
      ]
    }
    const offset = (page - 1) * limit
    const { rows, count } = await Product.findAndCountAll({ where, offset, limit: parseInt(limit), order: [['createdAt', 'DESC']] })
    return { data: rows, total: count, page: parseInt(page), limit: parseInt(limit) }
  }

  async createProduct(data) {
    const product = await Product.create(data)
    await Product.update(
      { approvalStatus: 'Closed', status: 'Inactive' },
      { where: { productNo: product.productNo, id: { [Op.ne]: product.id }, status: { [Op.ne]: 'Inactive' } } }
    )
    emitEvent('product.created', { productId: product.id, productNo: product.productNo, name: product.name, revision: product.revision })
    notifyInApp({
      eventKey: 'product_revision_created',
      title: 'New product revision created',
      body: `${product.productNo} Rev ${product.revision || '-'}`,
      link: '/dashboard/engineering/product-detail',
      data: { productId: product.id, productNo: product.productNo, revision: product.revision },
      target: { role: 'qa-inspector' },
    })
    return product
  }

  async findProductById(id) {
    const product = await Product.findByPk(id)
    if (!product) throw new NotFoundError('Product')
    return product
  }

  async updateProduct(id, data) {
    const product = await this.findProductById(id)
    if (product.approvalStatus === 'Closed' && (data.status === 'Active' || data.approvalStatus === 'Approved')) {
      throw new AppError(400, 'A Closed revision cannot be re-activated. Create a new revision instead.')
    }
    await product.update(data)
    const nowActive = product.status === 'Active'
    if (data.approvalStatus === 'Approved' || nowActive) {
      await Product.update(
        { status: 'Inactive' },
        { where: { productNo: product.productNo, id: { [Op.ne]: id }, status: 'Active' } }
      )
      await product.update({ status: 'Active' })
    }
    return product
  }

  async activateProductRevision(id) {
    const product = await this.findProductById(id)
    if (product.status === 'Active') {
      throw new AppError(400, 'This revision is already active')
    }
    await sequelize.transaction(async (t) => {
      await Product.update(
        { status: 'Inactive', approvalStatus: 'Closed' },
        { where: { productNo: product.productNo, id: { [Op.ne]: id }, status: 'Active' }, transaction: t }
      )
      await product.update(
        { status: 'Active', approvalStatus: product.approvalStatus === 'Closed' ? 'Approved' : product.approvalStatus },
        { transaction: t }
      )
    })
    notifyInApp({
      eventKey: 'product_revision_activated',
      title: 'Product revision activated',
      body: `${product.productNo} Rev ${product.revision || '-'}`,
      link: '/dashboard/engineering/product-detail',
      data: { productId: product.id, productNo: product.productNo, revision: product.revision },
      target: { role: 'qa-inspector' },
    })
    return product
  }

  async deleteProduct(id) {
    const product = await this.findProductById(id)
    await product.destroy()
    return { id }
  }

  /* ─────────── PART ─────────── */

  async findAllParts(query) {
    const { search, page = 1, limit = 50 } = query
    const where = {}
    if (search) {
      where[Op.or] = [
        { partNo: { [Op.iLike]: `%${search}%` } },
        { name: { [Op.iLike]: `%${search}%` } },
        { drawingNo: { [Op.iLike]: `%${search}%` } },
      ]
    }
    const offset = (page - 1) * limit
    const { rows, count } = await Part.findAndCountAll({ where, offset, limit: parseInt(limit), order: [['createdAt', 'DESC']] })
    return { data: rows, total: count, page: parseInt(page), limit: parseInt(limit) }
  }

  async createPart(data) {
    return Part.create(data)
  }

  async findPartById(id) {
    const part = await Part.findByPk(id)
    if (!part) throw new NotFoundError('Part')
    return part
  }

  async updatePart(id, data) {
    const part = await this.findPartById(id)
    await part.update(data)
    return part
  }

  async deletePart(id) {
    const part = await this.findPartById(id)
    await part.destroy()
    return { id }
  }

  /* ─────────── BOM ─────────── */

  async findAllBOMs(query) {
    const { search, productPartId, productPartNo, page = 1, limit = 50 } = query
    const where = {}
    if (search) {
      where[Op.or] = [
        { productPartNo: { [Op.iLike]: `%${search}%` } },
        { componentPartNo: { [Op.iLike]: `%${search}%` } },
        { componentPartName: { [Op.iLike]: `%${search}%` } },
      ]
    }
    if (productPartId) where.productPartId = { [Op.iLike]: `%${productPartId}%` }
    if (productPartNo) {
      const normalized = String(productPartNo).trim()
      const basePartNo = normalized.split(' - ')[0].trim()
      where[Op.and] = [{
        [Op.or]: [
          { productPartNo: { [Op.iLike]: normalized } },
          ...(basePartNo ? [
            { productPartNo: { [Op.iLike]: basePartNo } },
            { productPartNo: { [Op.iLike]: `${basePartNo} - %` } },
          ] : []),
        ],
      }]
    }
    const offset = (page - 1) * limit
    const { rows, count } = await BOM.findAndCountAll({ where, offset, limit: parseInt(limit), order: [['createdAt', 'DESC']] })
    return { data: rows, total: count, page: parseInt(page), limit: parseInt(limit) }
  }

  async createBOM(data) {
    return BOM.create(data)
  }

  async findBOMById(id) {
    const bom = await BOM.findByPk(id)
    if (!bom) throw new NotFoundError('BOM')
    return bom
  }

  async updateBOM(id, data) {
    const bom = await this.findBOMById(id)
    await bom.update(data)
    return bom
  }

  async deleteBOM(id) {
    const bom = await this.findBOMById(id)
    await bom.destroy()
    return { id }
  }

  /* ─────────── ENGINEERING CHANGE NOTE ─────────── */

  async findAllEngineeringChangeNotes(query) {
    const { search, productId, page = 1, limit = 50 } = query
    const where = {}
    if (search) {
      where[Op.or] = [
        { ecnNo: { [Op.iLike]: `%${search}%` } },
        { productNo: { [Op.iLike]: `%${search}%` } },
        { name: { [Op.iLike]: `%${search}%` } },
        { ecnDetails: { [Op.iLike]: `%${search}%` } },
      ]
    }
    if (productId) where.productId = { [Op.iLike]: `%${productId}%` }
    const offset = (page - 1) * limit
    const { rows, count } = await EngineeringChangeNote.findAndCountAll({ where, offset, limit: parseInt(limit), order: [['createdAt', 'DESC']] })
    const ecnIds = rows.map((r) => r.id)
    const actions = ecnIds.length
      ? await EngineeringChangeAction.findAll({ where: { ecnId: { [Op.in]: ecnIds } }, order: [['sequenceNo', 'ASC'], ['createdAt', 'ASC']] })
      : []
    const byEcn = actions.reduce((acc, a) => {
      ;(acc[a.ecnId] = acc[a.ecnId] || []).push(a)
      return acc
    }, {})
    const data = rows.map((r) => {
      const item = r.toJSON()
      item.actions = byEcn[r.id] || []
      return item
    })
    return { data, total: count, page: parseInt(page), limit: parseInt(limit) }
  }

  async createEngineeringChangeNote(data) {
    const { actions, ...ecnData } = data
    const ecn = await EngineeringChangeNote.create(ecnData)
    if (actions && actions.length > 0) {
      await EngineeringChangeAction.bulkCreate(actions.map((a, i) => ({ ...a, ecnId: ecn.id, sequenceNo: i })))
      this._notifyActionAssignees(ecn, actions)
    }
    const result = await this.findEngineeringChangeNoteById(ecn.id)
    emitEvent('ecn.created', { ecnId: ecn.id, ecnNumber: ecn.ecnNumber, title: ecn.title, productNo: ecn.productNo })
    return result
  }

  _notifyActionAssignees(ecn, actions) {
    const assigneeIds = [...new Set((actions || []).map((a) => a.employeeId).filter(Boolean))]
    if (!assigneeIds.length) return
    notifyInApp({
      eventKey: 'ecn_action_assigned',
      title: 'ECN action assigned to you',
      body: `ECN ${ecn.ecnNo} — you have been assigned action(s)`,
      link: '/dashboard/engineering/engineering-change-note-review',
      data: { ecnId: ecn.id, ecnNo: ecn.ecnNo },
      target: { userIds: assigneeIds },
    })
  }

  async findEngineeringChangeNoteById(id) {
    const ecn = await EngineeringChangeNote.findByPk(id)
    if (!ecn) throw new NotFoundError('Engineering Change Note')
    const item = ecn.toJSON()
    item.actions = await EngineeringChangeAction.findAll({ where: { ecnId: id }, order: [['sequenceNo', 'ASC'], ['createdAt', 'ASC']] })
    return item
  }

  async updateEngineeringChangeNote(id, data) {
    const existing = await this.findEngineeringChangeNoteById(id)
    if (existing.approvalStatus === 'Approved' && data.actions) {
      throw new AppError(403, 'Approved ECN actions cannot be edited')
    }
    const { actions, ...ecnData } = data
    delete ecnData.approvalStatus
    await EngineeringChangeNote.update(ecnData, { where: { id } })
    if (actions) {
      await EngineeringChangeAction.destroy({ where: { ecnId: id } })
      if (actions.length > 0) {
        await EngineeringChangeAction.bulkCreate(actions.map((a, i) => ({ ...a, ecnId: id, sequenceNo: i })))
        this._notifyActionAssignees({ id, ecnNo: existing.ecnNo }, actions)
      }
    }
    return this.findEngineeringChangeNoteById(id)
  }

  async deleteEngineeringChangeNote(id) {
    await this.findEngineeringChangeNoteById(id)
    await EngineeringChangeAction.destroy({ where: { ecnId: id } })
    await EngineeringChangeNote.destroy({ where: { id } })
    return { id }
  }

  async approveEngineeringChangeNote(id, user) {
    const ecn = await EngineeringChangeNote.findByPk(id)
    if (!ecn) throw new NotFoundError('Engineering Change Note')
    if (ecn.approvalStatus === 'Approved') {
      throw new AppError(400, 'ECN is already approved')
    }
    const actions = await EngineeringChangeAction.findAll({ where: { ecnId: id } })
    const pending = actions.filter((a) => a.status !== 'Completed')
    if (pending.length > 0) {
      throw new AppError(409, `All ${actions.length} actions must be completed before the ECN can be approved (${pending.length} pending)`)
    }
    const approvedBy = user?.email || user?.id || null
    await ecn.update({
      approvalStatus: 'Approved',
      approvedBy,
      approvedAt: new Date(),
    })
    const result = await this.findEngineeringChangeNoteById(id)
    emitEvent('ecn.approved', { ecnId: ecn.id, ecnNumber: ecn.ecnNumber, title: ecn.title, approvedBy })
    return result
  }

  async updateEngineeringChangeActionStatus(ecnId, actionId, status, user) {
    const ecn = await EngineeringChangeNote.findByPk(ecnId)
    if (!ecn) throw new NotFoundError('Engineering Change Note')
    const action = await EngineeringChangeAction.findOne({ where: { id: actionId, ecnId } })
    if (!action) throw new NotFoundError('Engineering Change Action')
    const admin = isAdminUser(user)
    if (action.employeeId !== user?.id && !admin) {
      throw new AppError(403, 'Only the assigned employee can take this action')
    }
    if (status === 'Completed' && !admin) {
      const allActions = await EngineeringChangeAction.findAll({ where: { ecnId }, order: [['sequenceNo', 'ASC'], ['createdAt', 'ASC']] })
      const index = allActions.findIndex((a) => a.id === actionId)
      const pendingBefore = allActions.slice(0, index).some((a) => a.status !== 'Completed')
      if (pendingBefore) {
        throw new AppError(409, 'Previous actions must be completed before this action can be completed')
      }
    }
    let completedBy = null
    if (status === 'Completed') completedBy = await this._resolveCompleterName(user, action)
    await action.update({
      status,
      completedAt: status === 'Completed' ? new Date() : null,
      completedBy,
    })
    return this.findEngineeringChangeNoteById(ecnId)
  }

  async _resolveCompleterName(user, action) {
    if (!user) return action.employeeName || null
    if (user.id === action.employeeId && action.employeeName) return action.employeeName
    try {
      const result = await callInternalApi(`${AUTH_SERVICE_URL}/internal/users/${user.id}`)
      if (result?.data?.name) return result.data.name
    } catch (err) { /* fall back below */ }
    return user.email || action.employeeName || null
  }

  /* ─────────── PROCESS DETAIL ─────────── */

  async findAllProcessDetails(query) {
    const { search, productId, page = 1, limit = 50 } = query
    const where = {}
    if (search) {
      where[Op.or] = [
        { productNumber: { [Op.iLike]: `%${search}%` } },
        { operationDetail: { [Op.iLike]: `%${search}%` } },
        { programNumber: { [Op.iLike]: `%${search}%` } },
      ]
    }
    if (productId) where.productId = { [Op.iLike]: `%${productId}%` }
    const offset = (page - 1) * limit
    const { rows, count } = await ProcessDetail.findAndCountAll({
      where, offset, limit: parseInt(limit),
      order: [['createdAt', 'DESC'], ['id', 'DESC']],
    })
    return { data: rows, total: count, page: parseInt(page), limit: parseInt(limit) }
  }

  async createProcessDetail(data) {
    if (data.sequenceNo == null) {
      const maxSeq = await ProcessDetail.max('sequenceNo', { where: { productId: data.productId } })
      data.sequenceNo = (Number(maxSeq) || 0) + 1
    }
    return ProcessDetail.create(data)
  }

  async findProcessDetailById(id) {
    const processDetail = await ProcessDetail.findByPk(id)
    if (!processDetail) throw new NotFoundError('Process Detail')
    return processDetail
  }

  async updateProcessDetail(id, data) {
    const processDetail = await this.findProcessDetailById(id)
    await processDetail.update(data)
    return processDetail
  }

  async deleteProcessDetail(id) {
    const processDetail = await this.findProcessDetailById(id)
    await processDetail.destroy()
    return { id }
  }

  /* ─────────── PROCESS MACHINE MAPPING ─────────── */

  async findAllProcessMachineMappings(query) {
    const { search, productId, machineName, page = 1, limit = 50 } = query
    const where = {}
    if (search) {
      where[Op.or] = [
        { productNumber: { [Op.iLike]: `%${search}%` } },
        { operationDetail: { [Op.iLike]: `%${search}%` } },
        { machineName: { [Op.iLike]: `%${search}%` } },
      ]
    }
    if (productId) where.productId = { [Op.iLike]: `%${productId}%` }
    if (machineName) where.machineName = { [Op.iLike]: `%${machineName}%` }
    const offset = (page - 1) * limit
    const { rows, count } = await ProcessMachineMapping.findAndCountAll({
      where, offset, limit: parseInt(limit),
      order: [['createdAt', 'DESC'], ['id', 'DESC']],
    })
    return { data: rows, total: count, page: parseInt(page), limit: parseInt(limit) }
  }

  async createProcessMachineMapping(data) {
    return ProcessMachineMapping.create(data)
  }

  async findProcessMachineMappingById(id) {
    const mapping = await ProcessMachineMapping.findByPk(id)
    if (!mapping) throw new NotFoundError('Process Machine Mapping')
    return mapping
  }

  async updateProcessMachineMapping(id, data) {
    const mapping = await this.findProcessMachineMappingById(id)
    await mapping.update(data)
    return mapping
  }

  async deleteProcessMachineMapping(id) {
    const mapping = await this.findProcessMachineMappingById(id)
    await mapping.destroy()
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

    const [productCount, partCount, bomCount, bomQtyRows, ecnCount, ecnMonth, processCount, mappingCount] = await Promise.all([
      Product.count({ where: dateWhere }),
      Part.count({ where: dateWhere }),
      BOM.count({ where: dateWhere }),
      BOM.findAll({ where: dateWhere, attributes: [[sequelize.fn('SUM', sequelize.fn('COALESCE', sequelize.col('quantity_required'), 0)), 'quantity']], raw: true }),
      EngineeringChangeNote.count({ where: dateWhere }),
      EngineeringChangeNote.findAll({ attributes: monthGroup('date'), where: dateWhere, group: [sequelize.fn('date_trunc', 'month', sequelize.col('date'))], raw: true }),
      ProcessDetail.count({ where: dateWhere }),
      ProcessMachineMapping.count({ where: dateWhere }),
    ])

    return {
      products: { total: productCount },
      parts: { total: partCount },
      boms: { total: bomCount, totalComponentQuantity: Number(bomQtyRows[0]?.quantity) || 0 },
      engineeringChangeNotes: { total: ecnCount, byMonth: ecnMonth },
      processDetails: { total: processCount },
      processMachineMappings: { total: mappingCount },
    }
  }
}

module.exports = { EngineeringService, engineeringService: new EngineeringService() }
