const { Router } = require('express')
const { authenticate, requirePermission } = require('../middleware')
const healthRoutes = require('./health.routes')
const categoryRoutes = require('./category.routes')
const itemRoutes = require('./item.routes')
const planRoutes = require('./plan.routes')
const assignmentRoutes = require('./assignment.routes')
const externalTrainingRoutes = require('./external-training.routes')
const skillMatrixRoutes = require('./skill-matrix.routes')
const competencyRoutes = require('./competency.routes')
const { trainingController } = require('../controllers')
const { TrainingCategory, TrainingItem, TrainingPlan, TrainingPlanItem, TrainingAssignment, TrainingRecord } = require('../models')

const router = Router()
router.use('/health', healthRoutes)
router.use('/categories', categoryRoutes)
router.use('/items', itemRoutes)
router.use('/plans', planRoutes)
router.use('/assignments', assignmentRoutes)
router.use('/external-trainings', externalTrainingRoutes)
router.use('/skill-matrices', skillMatrixRoutes)
router.use('/competencies', competencyRoutes)
router.get('/stats', authenticate, requirePermission('ALL_ACCESS'), trainingController.getStats)

const depMap = {
  trainingcategory: [
    { model: 'TrainingItem', desc: 'Training Items', check: async (id) => TrainingItem.count({ where: { categoryId: id }, paranoid: false }) },
    { model: 'TrainingPlan', desc: 'Training Plans', check: async (id) => TrainingPlan.count({ where: { categoryId: id }, paranoid: false }) },
  ],
  trainingitem: [
    { model: 'TrainingPlanItem', desc: 'Plan Items', check: async (id) => TrainingPlanItem.count({ where: { trainingItemId: id }, paranoid: false }) },
    { model: 'TrainingAssignment', desc: 'Assignments', check: async (id) => TrainingAssignment.count({ where: { trainingItemId: id }, paranoid: false }) },
    { model: 'TrainingRecord', desc: 'Training Records', check: async (id) => TrainingRecord.count({ where: { trainingItemId: id }, paranoid: false }) },
  ],
  trainingplan: [
    { model: 'TrainingPlanItem', desc: 'Plan Items', check: async (id) => TrainingPlanItem.count({ where: { planId: id }, paranoid: false }) },
    { model: 'TrainingAssignment', desc: 'Assignments', check: async (id) => TrainingAssignment.count({ where: { trainingPlanId: id }, paranoid: false }) },
  ],
  trainingassignment: [
    { model: 'TrainingRecord', desc: 'Training Records', check: async (id) => TrainingRecord.count({ where: { assignmentId: id }, paranoid: false }) },
  ],
}

router.get('/check-dependencies/:model/:id', authenticate, async (req, res) => {
  try {
    const { model, id } = req.params
    const checks = depMap[model.toLowerCase()]
    if (!checks) return res.json({ success: true, data: { dependencies: [] } })
    const results = await Promise.all(checks.map(async (d) => ({ model: d.model, description: d.desc, count: await d.check(id) })))
    res.json({ success: true, data: { dependencies: results } })
  } catch (err) {
    res.status(500).json({ success: false, message: err.message })
  }
})

module.exports = router
