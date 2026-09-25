const { Op } = require('sequelize')
const { sequelize, TrainingCategory, TrainingItem, TrainingPlan, TrainingPlanItem, TrainingAssignment, TrainingRecord, ExternalTraining, SkillMatrix, Competency } = require('../models')
const { AppError, NotFoundError, ValidationError, decryptAssociations, emitEvent } = require('@aerospace/shared-utils')

function generateId(prefix, num) {
  return `${prefix}-${new Date().getFullYear()}-${String(num).padStart(3, '0')}`
}

class TrainingService {

  /* ─────────── CATEGORIES ─────────── */

  async findAllCategories(query) {
    const { search, isActive, page = 1, limit = 100 } = query
    const where = {}
    if (search) {
      where[Op.or] = [
        { name: { [Op.iLike]: `%${search}%` } },
        { description: { [Op.iLike]: `%${search}%` } },
      ]
    }
    if (isActive !== undefined && isActive !== '') where.isActive = isActive === 'true'
    const offset = (page - 1) * limit
    const { rows, count } = await TrainingCategory.findAndCountAll({ where, offset, limit: parseInt(limit), order: [['sortOrder', 'ASC'], ['createdAt', 'DESC']] })
    return { data: rows, total: count, page: parseInt(page), limit: parseInt(limit) }
  }

  async createCategory(data) {
    return TrainingCategory.create(data)
  }

  async findCategoryById(id) {
    const cat = await TrainingCategory.findByPk(id)
    if (!cat) throw new NotFoundError('Training Category')
    return cat
  }

  async updateCategory(id, data) {
    const cat = await this.findCategoryById(id)
    await cat.update(data)
    return cat
  }

  async deleteCategory(id) {
    const cat = await this.findCategoryById(id)
    await cat.destroy()
    return { id }
  }

  /* ─────────── ITEMS ─────────── */

  async findAllItems(query) {
    const { search, status, categoryId, page = 1, limit = 50 } = query
    const where = {}
    if (search) {
      where[Op.or] = [
        { name: { [Op.iLike]: `%${search}%` } },
        { itemId: { [Op.iLike]: `%${search}%` } },
        { description: { [Op.iLike]: `%${search}%` } },
      ]
    }
    if (status) where.status = status
    if (categoryId) where.categoryId = categoryId
    const offset = (page - 1) * limit
    const { rows, count } = await TrainingItem.findAndCountAll({
      where, offset, limit: parseInt(limit), order: [['createdAt', 'DESC']],
      include: [{ model: TrainingCategory, as: 'category', attributes: ['id', 'name', 'color'] }],
    })
    return { data: rows, total: count, page: parseInt(page), limit: parseInt(limit) }
  }

  async createItem(data, meta = {}) {
    const count = await TrainingItem.count()
    const itemId = generateId('TRN', count + 1)
    const item = await TrainingItem.create({ ...data, itemId, createdBy: meta.userId, updatedBy: meta.userId })
    return this.findItemById(item.id)
  }

  async findItemById(id) {
    const item = await TrainingItem.findByPk(id, {
      include: [
        { model: TrainingCategory, as: 'category', attributes: ['id', 'name', 'color'] },
      ],
    })
    if (!item) throw new NotFoundError('Training Item')
    return item
  }

  async updateItem(id, data, meta = {}) {
    const item = await this.findItemById(id)
    await item.update({ ...data, updatedBy: meta.userId })
    return this.findItemById(id)
  }

  async deleteItem(id) {
    const item = await this.findItemById(id)
    await item.destroy()
    return { id }
  }

  /* ─────────── PLANS ─────────── */

  async findAllPlans(query) {
    const { search, status, categoryId, page = 1, limit = 50 } = query
    const where = {}
    if (search) {
      where[Op.or] = [
        { name: { [Op.iLike]: `%${search}%` } },
        { planId: { [Op.iLike]: `%${search}%` } },
        { description: { [Op.iLike]: `%${search}%` } },
      ]
    }
    if (status) where.status = status
    if (categoryId) where.categoryId = categoryId
    const offset = (page - 1) * limit
    const { rows, count } = await TrainingPlan.findAndCountAll({
      where, offset, limit: parseInt(limit), order: [['createdAt', 'DESC']],
      include: [
        { model: TrainingCategory, as: 'category', attributes: ['id', 'name', 'color'] },
        {
          model: TrainingPlanItem, as: 'planItems',
          include: [{ model: TrainingItem, as: 'trainingItem', attributes: ['id', 'itemId', 'name', 'durationMinutes', 'status'] }],
        },
      ],
    })
    return { data: rows, total: count, page: parseInt(page), limit: parseInt(limit) }
  }

  async createPlan(data, meta = {}) {
    const count = await TrainingPlan.count()
    const planId = generateId('PLN', count + 1)
    const { items, ...planData } = data
    const plan = await TrainingPlan.create({ ...planData, planId, createdBy: meta.userId, updatedBy: meta.userId })
    if (items && items.length > 0) {
      const planItems = items.map((item, idx) => ({
        planId: plan.id,
        trainingItemId: item.trainingItemId,
        sortOrder: item.sortOrder ?? idx,
        isRequired: item.isRequired !== false,
      }))
      await TrainingPlanItem.bulkCreate(planItems)
    }
    return this.findPlanById(plan.id)
  }

  async findPlanById(id) {
    const plan = await TrainingPlan.findByPk(id, {
      include: [
        { model: TrainingCategory, as: 'category', attributes: ['id', 'name', 'color'] },
        {
          model: TrainingPlanItem, as: 'planItems',
          include: [{ model: TrainingItem, as: 'trainingItem' }],
          order: [['sortOrder', 'ASC']],
        },
      ],
    })
    if (!plan) throw new NotFoundError('Training Plan')
    return plan
  }

  async updatePlan(id, data, meta = {}) {
    const plan = await this.findPlanById(id)
    const { items, ...planData } = data
    await plan.update({ ...planData, updatedBy: meta.userId })
    if (items !== undefined) {
      await TrainingPlanItem.destroy({ where: { planId: id } })
      if (items.length > 0) {
        const planItems = items.map((item, idx) => ({
          planId: id,
          trainingItemId: item.trainingItemId,
          sortOrder: item.sortOrder ?? idx,
          isRequired: item.isRequired !== false,
        }))
        await TrainingPlanItem.bulkCreate(planItems)
      }
    }
    return this.findPlanById(id)
  }

  async deletePlan(id) {
    const plan = await this.findPlanById(id)
    await TrainingPlanItem.destroy({ where: { planId: id } })
    await plan.destroy()
    return { id }
  }

  /* ─────────── ASSIGNMENTS ─────────── */

  async findAllAssignments(query) {
    const { search, status, userId, trainingPlanId, trainingItemId, page = 1, limit = 50 } = query
    const where = {}
    if (search) {
      where[Op.or] = [
        { assignmentId: { [Op.iLike]: `%${search}%` } },
        { userName: { [Op.iLike]: `%${search}%` } },
      ]
    }
    if (status) where.status = status
    if (userId) where.userId = userId
    if (trainingPlanId) where.trainingPlanId = trainingPlanId
    if (trainingItemId) where.trainingItemId = trainingItemId
    const offset = (page - 1) * limit
    const { rows, count } = await TrainingAssignment.findAndCountAll({
      where, offset, limit: parseInt(limit), order: [['createdAt', 'DESC']],
      include: [
        { model: TrainingPlan, as: 'trainingPlan', attributes: ['id', 'planId', 'name'] },
        { model: TrainingItem, as: 'trainingItem', attributes: ['id', 'itemId', 'name'] },
      ],
    })
    return { data: rows, total: count, page: parseInt(page), limit: parseInt(limit) }
  }

  async createAssignment(data, meta = {}) {
    if (!data.trainingPlanId && !data.trainingItemId) {
      throw new ValidationError('Either trainingPlanId or trainingItemId is required')
    }
    const count = await TrainingAssignment.count()
    const assignmentId = generateId('TRAS', count + 1)
    const assignment = await TrainingAssignment.create({
      ...data,
      assignmentId,
      assignedBy: meta.userId,
      assignedByName: meta.email,
    })
    if (data.trainingPlanId) {
      const plan = await TrainingPlan.findByPk(data.trainingPlanId, {
        include: [{ model: TrainingPlanItem, as: 'planItems' }],
      })
      if (plan && plan.planItems) {
        for (const pi of plan.planItems) {
          await TrainingRecord.create({
            assignmentId: assignment.id,
            trainingItemId: pi.trainingItemId,
            userId: data.userId,
          })
        }
      }
      emitEvent('training.assigned', { assignmentId: assignment.id, assignmentId2: assignment.assignmentId, userId: data.userId, planName: plan?.name })
    } else if (data.trainingItemId) {
      await TrainingRecord.create({
        assignmentId: assignment.id,
        trainingItemId: data.trainingItemId,
        userId: data.userId,
      })
    }
    return this.findAssignmentById(assignment.id)
  }

  async findAssignmentById(id) {
    const assignment = await TrainingAssignment.findByPk(id, {
      include: [
        { model: TrainingPlan, as: 'trainingPlan', include: [{ model: TrainingPlanItem, as: 'planItems', include: [{ model: TrainingItem, as: 'trainingItem' }] }] },
        { model: TrainingItem, as: 'trainingItem' },
        { model: TrainingRecord, as: 'records', include: [{ model: TrainingItem, as: 'trainingItem' }] },
      ],
    })
    if (!assignment) throw new NotFoundError('Training Assignment')
    return assignment
  }

  async updateAssignment(id, data) {
    const assignment = await this.findAssignmentById(id)
    if (data.status === 'completed') {
      data.completedAt = new Date()
      data.progressPercent = 100
    }
    if (data.status === 'in_progress' && !assignment.startedAt) {
      data.startedAt = new Date()
    }
    await assignment.update(data)
    return this.findAssignmentById(id)
  }

  async deleteAssignment(id) {
    const assignment = await this.findAssignmentById(id)
    await TrainingRecord.destroy({ where: { assignmentId: id } })
    await assignment.destroy()
    return { id }
  }

  /* ─────────── RECORDS ─────────── */

  async findRecordsByAssignment(assignmentId) {
    return TrainingRecord.findAll({
      where: { assignmentId },
      include: [{ model: TrainingItem, as: 'trainingItem', attributes: ['id', 'itemId', 'name', 'durationMinutes', 'documentUrl', 'videoUrl'] }],
      order: [['createdAt', 'DESC']],
    })
  }

  async updateRecord(id, data) {
    const record = await TrainingRecord.findByPk(id)
    if (!record) throw new NotFoundError('Training Record')
    if (data.status === 'completed') {
      data.completedAt = new Date()
    }
    if (data.status === 'in_progress' && !record.startedAt) {
      data.startedAt = new Date()
    }
    await record.update(data)
    const assignment = await TrainingAssignment.findByPk(record.assignmentId, {
      include: [{ model: TrainingRecord, as: 'records' }],
    })
    if (assignment) {
      const records = assignment.records || []
      const completed = records.filter(r => r.status === 'completed').length
      const percent = records.length > 0 ? Math.round((completed / records.length) * 100) : 0
      const newStatus = percent === 100 ? 'completed' : percent > 0 ? 'in_progress' : assignment.status
      await assignment.update({ progressPercent: percent, status: newStatus })
    }
    return record
  }

  /* ─────────── STATS ─────────── */

  async getStats() {
    const [categories, items, plans, assignments, completed, inProgress, pending, overdue] = await Promise.all([
      TrainingCategory.count({ where: { isActive: true } }),
      TrainingItem.count({ where: { status: 'active' } }),
      TrainingPlan.count({ where: { status: 'active' } }),
      TrainingAssignment.count(),
      TrainingAssignment.count({ where: { status: 'completed' } }),
      TrainingAssignment.count({ where: { status: 'in_progress' } }),
      TrainingAssignment.count({ where: { status: 'pending' } }),
      TrainingAssignment.count({ where: { status: 'overdue' } }),
    ])
    const completionRate = assignments > 0 ? Math.round((completed / assignments) * 100) : 0
    return { categories, items, plans, assignments, completed, inProgress, pending, overdue, completionRate }
  }

  /* ─────────── EXTERNAL TRAINING ─────────── */

  async findAllExternalTrainings({ search, status, effectiveness, page, limit } = {}) {
    const where = { deletedAt: null }
    if (status) where.status = status
    if (effectiveness) where.effectiveness = effectiveness
    if (search) {
      where[Op.or] = [
        { topic: { [Op.iLike]: `%${search}%` } },
        { certificateIssuedBy: { [Op.iLike]: `%${search}%` } },
        { evaluatedBy: { [Op.iLike]: `%${search}%` } },
      ]
    }
    const effectiveLimit = limit ? Math.min(limit, 200) : 100
    const effectivePage = page || 1
    const offset = (effectivePage - 1) * effectiveLimit
    const { count, rows } = await ExternalTraining.findAndCountAll({
      where,
      order: [['createdAt', 'DESC']],
      limit: effectiveLimit,
      offset,
    })
    return { data: rows, total: count, page: effectivePage, limit: effectiveLimit }
  }

  async findExternalTrainingById(id) {
    const record = await ExternalTraining.findByPk(id)
    if (!record) throw new NotFoundError('ExternalTraining')
    await decryptAssociations({ record })
    return record
  }

  async createExternalTraining(data, meta) {
    const payload = { ...data, createdBy: meta?.email || meta?.userId || null }
    const created = await ExternalTraining.create(payload)
    return this.findExternalTrainingById(created.id)
  }

  async updateExternalTraining(id, data, meta) {
    const record = await this.findExternalTrainingById(id)
    await record.update({ ...data, updatedBy: meta?.email || meta?.userId || null })
    return this.findExternalTrainingById(id)
  }

  async deleteExternalTraining(id) {
    const record = await this.findExternalTrainingById(id)
    await record.destroy()
    return { id }
  }

  /* ─────────── SKILL MATRIX ─────────── */

  async findAllSkillMatrices(query) {
    const { search, department, level, page = 1, limit = 50 } = query
    const where = {}
    if (search) {
      where[Op.or] = [
        { employeeName: { [Op.iLike]: `%${search}%` } },
        { employeeCode: { [Op.iLike]: `%${search}%` } },
        { department: { [Op.iLike]: `%${search}%` } },
      ]
    }
    if (department) where.department = department
    if (level) where.level = level
    const offset = (page - 1) * limit
    const { rows, count } = await SkillMatrix.findAndCountAll({ where, offset, limit: parseInt(limit), order: [['createdAt', 'DESC']] })
    return { data: rows, total: count, page: parseInt(page), limit: parseInt(limit) }
  }

  async createSkillMatrix(data) {
    const active = await SkillMatrix.findOne({ where: { employeeId: data.employeeId } })
    if (active) throw new ValidationError('A skill matrix already exists for this employee')
    const deleted = await SkillMatrix.findOne({ where: { employeeId: data.employeeId }, paranoid: false })
    if (deleted) {
      await deleted.restore()
      await deleted.update(data)
      return deleted
    }
    return SkillMatrix.create(data)
  }

  async findSkillMatrixById(id) {
    const record = await SkillMatrix.findByPk(id)
    if (!record) throw new NotFoundError('Skill Matrix')
    return record
  }

  async updateSkillMatrix(id, data) {
    const record = await this.findSkillMatrixById(id)
    await record.update(data)
    return record
  }

  async deleteSkillMatrix(id) {
    const record = await this.findSkillMatrixById(id)
    await record.destroy()
    return { id }
  }

  /* ─────────── COMPETENCY ─────────── */

  async findAllCompetencies(query) {
    const { search, isActive, page = 1, limit = 100 } = query
    const where = {}
    if (search) {
      where[Op.or] = [
        { name: { [Op.iLike]: `%${search}%` } },
        { description: { [Op.iLike]: `%${search}%` } },
        { category: { [Op.iLike]: `%${search}%` } },
        { eligibility: { [Op.iLike]: `%${search}%` } },
        { basicSkill: { [Op.iLike]: `%${search}%` } },
      ]
    }
    if (isActive !== undefined && isActive !== '') where.isActive = isActive === 'true'
    const offset = (page - 1) * limit
    const { rows, count } = await Competency.findAndCountAll({ where, offset, limit: parseInt(limit), order: [['sortOrder', 'ASC'], ['createdAt', 'DESC']] })
    return { data: rows, total: count, page: parseInt(page), limit: parseInt(limit) }
  }

  async createCompetency(data) {
    if (data.roleId) {
      const existingRole = await Competency.findOne({ where: { roleId: data.roleId } })
      if (existingRole) throw new ValidationError('A competency for this role already exists')
    }
    if (data.name) {
      const active = await Competency.findOne({ where: { name: data.name } })
      if (active) throw new ValidationError('A competency with this name already exists')
      const deleted = await Competency.findOne({ where: { name: data.name }, paranoid: false })
      if (deleted) {
        await deleted.restore()
        await deleted.update(data)
        return deleted
      }
    }
    return Competency.create(data)
  }

  async findCompetencyById(id) {
    const record = await Competency.findByPk(id)
    if (!record) throw new NotFoundError('Competency')
    return record
  }

  async updateCompetency(id, data) {
    const record = await this.findCompetencyById(id)
    if (data.name && data.name !== record.name) {
      const existing = await Competency.findOne({ where: { name: data.name, id: { [Op.ne]: id } } })
      if (existing) throw new ValidationError('A competency with this name already exists')
    }
    if (data.roleId !== undefined && data.roleId !== record.roleId && data.roleId) {
      const existingRole = await Competency.findOne({ where: { roleId: data.roleId, id: { [Op.ne]: id } } })
      if (existingRole) throw new ValidationError('A competency for this role already exists')
    }
    await record.update(data)
    return record
  }

  async deleteCompetency(id) {
    const record = await this.findCompetencyById(id)
    await record.destroy()
    return { id }
  }
}

module.exports = { TrainingService, trainingService: new TrainingService() }
