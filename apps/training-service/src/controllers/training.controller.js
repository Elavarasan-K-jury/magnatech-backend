const { trainingService } = require('../services')
const { sendSuccess } = require('@aerospace/shared-utils')
const { TrainingCategory, TrainingItem, TrainingPlan } = require('../models')

function meta(req) {
  return { ip: req.ip, userAgent: req.headers['user-agent'], userId: req.user?.id, email: req.user?.email }
}

class TrainingController {
  async getCategoryOptions(_req, res, next) {
    try { sendSuccess(res, await TrainingCategory.findAll({ attributes: ['id', 'name'], order: [['name', 'ASC']] })) }
    catch (e) { next(e) }
  }

  async getItemOptions(_req, res, next) {
    try { sendSuccess(res, await TrainingItem.findAll({ where: { status: 'active' }, attributes: ['id', 'itemId', 'name'], order: [['name', 'ASC']] })) }
    catch (e) { next(e) }
  }

  async getPlanOptions(_req, res, next) {
    try { sendSuccess(res, await TrainingPlan.findAll({ where: { status: 'active' }, attributes: ['id', 'planId', 'name'], order: [['name', 'ASC']] })) }
    catch (e) { next(e) }
  }

  /* ─────────── CATEGORIES ─────────── */

  async findAllCategories(req, res, next) {
    try {
      const result = await trainingService.findAllCategories(req.query)
      sendSuccess(res, result.data, 'Categories fetched')
    } catch (e) { next(e) }
  }

  async createCategory(req, res, next) {
    try {
      const result = await trainingService.createCategory(req.body)
      sendSuccess(res, result, 'Category created', 201)
    } catch (e) { next(e) }
  }

  async findCategoryById(req, res, next) {
    try {
      const result = await trainingService.findCategoryById(req.params.id)
      sendSuccess(res, result, 'Category fetched')
    } catch (e) { next(e) }
  }

  async updateCategory(req, res, next) {
    try {
      const result = await trainingService.updateCategory(req.params.id, req.body)
      sendSuccess(res, result, 'Category updated')
    } catch (e) { next(e) }
  }

  async deleteCategory(req, res, next) {
    try {
      await trainingService.deleteCategory(req.params.id)
      sendSuccess(res, null, 'Category deleted')
    } catch (e) { next(e) }
  }

  /* ─────────── ITEMS ─────────── */

  async findAllItems(req, res, next) {
    try {
      const result = await trainingService.findAllItems(req.query)
      sendSuccess(res, result.data, 'Training items fetched')
    } catch (e) { next(e) }
  }

  async createItem(req, res, next) {
    try {
      const result = await trainingService.createItem(req.body, meta(req))
      sendSuccess(res, result, 'Training item created', 201)
    } catch (e) { next(e) }
  }

  async findItemById(req, res, next) {
    try {
      const result = await trainingService.findItemById(req.params.id)
      sendSuccess(res, result, 'Training item fetched')
    } catch (e) { next(e) }
  }

  async updateItem(req, res, next) {
    try {
      const result = await trainingService.updateItem(req.params.id, req.body, meta(req))
      sendSuccess(res, result, 'Training item updated')
    } catch (e) { next(e) }
  }

  async deleteItem(req, res, next) {
    try {
      await trainingService.deleteItem(req.params.id)
      sendSuccess(res, null, 'Training item deleted')
    } catch (e) { next(e) }
  }

  /* ─────────── PLANS ─────────── */

  async findAllPlans(req, res, next) {
    try {
      const result = await trainingService.findAllPlans(req.query)
      sendSuccess(res, result.data, 'Training plans fetched')
    } catch (e) { next(e) }
  }

  async createPlan(req, res, next) {
    try {
      const result = await trainingService.createPlan(req.body, meta(req))
      sendSuccess(res, result, 'Training plan created', 201)
    } catch (e) { next(e) }
  }

  async findPlanById(req, res, next) {
    try {
      const result = await trainingService.findPlanById(req.params.id)
      sendSuccess(res, result, 'Training plan fetched')
    } catch (e) { next(e) }
  }

  async updatePlan(req, res, next) {
    try {
      const result = await trainingService.updatePlan(req.params.id, req.body, meta(req))
      sendSuccess(res, result, 'Training plan updated')
    } catch (e) { next(e) }
  }

  async deletePlan(req, res, next) {
    try {
      await trainingService.deletePlan(req.params.id)
      sendSuccess(res, null, 'Training plan deleted')
    } catch (e) { next(e) }
  }

  /* ─────────── ASSIGNMENTS ─────────── */

  async findAllAssignments(req, res, next) {
    try {
      const result = await trainingService.findAllAssignments(req.query)
      sendSuccess(res, result.data, 'Training assignments fetched')
    } catch (e) { next(e) }
  }

  async createAssignment(req, res, next) {
    try {
      const result = await trainingService.createAssignment(req.body, meta(req))
      sendSuccess(res, result, 'Training assignment created', 201)
    } catch (e) { next(e) }
  }

  async findAssignmentById(req, res, next) {
    try {
      const result = await trainingService.findAssignmentById(req.params.id)
      sendSuccess(res, result, 'Training assignment fetched')
    } catch (e) { next(e) }
  }

  async updateAssignment(req, res, next) {
    try {
      const result = await trainingService.updateAssignment(req.params.id, req.body)
      sendSuccess(res, result, 'Training assignment updated')
    } catch (e) { next(e) }
  }

  async deleteAssignment(req, res, next) {
    try {
      await trainingService.deleteAssignment(req.params.id)
      sendSuccess(res, null, 'Training assignment deleted')
    } catch (e) { next(e) }
  }

  /* ─────────── RECORDS ─────────── */

  async findRecordsByAssignment(req, res, next) {
    try {
      const result = await trainingService.findRecordsByAssignment(req.params.assignmentId)
      sendSuccess(res, result, 'Training records fetched')
    } catch (e) { next(e) }
  }

  async updateRecord(req, res, next) {
    try {
      const result = await trainingService.updateRecord(req.params.id, req.body)
      sendSuccess(res, result, 'Training record updated')
    } catch (e) { next(e) }
  }

  /* ─────────── SELF-SERVICE (employee) ─────────── */

  async selfStartAssignment(req, res, next) {
    try {
      const result = await trainingService.selfStartAssignment(req.params.id, req.user.id)
      sendSuccess(res, result, 'Training started')
    } catch (e) { next(e) }
  }

  async selfUpdateRecord(req, res, next) {
    try {
      const result = await trainingService.selfUpdateRecord(req.params.id, req.user.id, req.body)
      sendSuccess(res, result, 'Training record updated')
    } catch (e) { next(e) }
  }

  /* ─────────── STATS ─────────── */

  async getStats(req, res, next) {
    try {
      const result = await trainingService.getStats()
      sendSuccess(res, result, 'Training stats fetched')
    } catch (e) { next(e) }
  }

  /* ─────────── SKILL MATRIX ─────────── */

  async findAllSkillMatrices(req, res, next) {
    try {
      const result = await trainingService.findAllSkillMatrices(req.query)
      sendSuccess(res, result.data, 'Skill matrices fetched')
    } catch (e) { next(e) }
  }

  async createSkillMatrix(req, res, next) {
    try {
      const result = await trainingService.createSkillMatrix(req.body)
      sendSuccess(res, result, 'Skill matrix created', 201)
    } catch (e) { next(e) }
  }

  async findSkillMatrixById(req, res, next) {
    try {
      const result = await trainingService.findSkillMatrixById(req.params.id)
      sendSuccess(res, result, 'Skill matrix fetched')
    } catch (e) { next(e) }
  }

  async updateSkillMatrix(req, res, next) {
    try {
      const result = await trainingService.updateSkillMatrix(req.params.id, req.body)
      sendSuccess(res, result, 'Skill matrix updated')
    } catch (e) { next(e) }
  }

  async deleteSkillMatrix(req, res, next) {
    try {
      await trainingService.deleteSkillMatrix(req.params.id)
      sendSuccess(res, null, 'Skill matrix deleted')
    } catch (e) { next(e) }
  }

  /* ─────────── COMPETENCY ─────────── */

  async findAllCompetencies(req, res, next) {
    try {
      const result = await trainingService.findAllCompetencies(req.query)
      sendSuccess(res, result.data, 'Competencies fetched')
    } catch (e) { next(e) }
  }

  async createCompetency(req, res, next) {
    try {
      const result = await trainingService.createCompetency(req.body)
      sendSuccess(res, result, 'Competency created', 201)
    } catch (e) { next(e) }
  }

  async findCompetencyById(req, res, next) {
    try {
      const result = await trainingService.findCompetencyById(req.params.id)
      sendSuccess(res, result, 'Competency fetched')
    } catch (e) { next(e) }
  }

  async updateCompetency(req, res, next) {
    try {
      const result = await trainingService.updateCompetency(req.params.id, req.body)
      sendSuccess(res, result, 'Competency updated')
    } catch (e) { next(e) }
  }

  async deleteCompetency(req, res, next) {
    try {
      await trainingService.deleteCompetency(req.params.id)
      sendSuccess(res, null, 'Competency deleted')
    } catch (e) { next(e) }
  }
}

module.exports = { TrainingController, trainingController: new TrainingController() }
