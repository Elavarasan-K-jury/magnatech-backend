const { Router } = require('express')
const { trainingController } = require('../controllers')
const { authenticate, requirePermission, validateZod } = require('../middleware')
const { CreateCompetencyInput, UpdateCompetencyInput } = require('../schemas')
const { cacheMiddleware, invalidateCache } = require('@aerospace/shared-utils')

const router = Router()
router.use(authenticate)

router.get('/', requirePermission('TRAINING_COMPETENCY_VIEW'), cacheMiddleware('training:competencies', 60), trainingController.findAllCompetencies)
router.post('/', requirePermission('TRAINING_COMPETENCY_CREATE'), validateZod(CreateCompetencyInput), invalidateCache('training:competencies'), trainingController.createCompetency)
router.get('/:id', requirePermission('TRAINING_COMPETENCY_VIEW'), cacheMiddleware('training:competencies', 120), trainingController.findCompetencyById)
router.put('/:id', requirePermission('TRAINING_COMPETENCY_EDIT'), validateZod(UpdateCompetencyInput), invalidateCache('training:competencies'), trainingController.updateCompetency)
router.delete('/:id', requirePermission('TRAINING_COMPETENCY_DELETE'), invalidateCache('training:competencies'), trainingController.deleteCompetency)

module.exports = router
