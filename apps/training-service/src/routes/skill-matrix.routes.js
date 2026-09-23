const { Router } = require('express')
const { trainingController } = require('../controllers')
const { authenticate, requirePermission, validateZod } = require('../middleware')
const { CreateSkillMatrixInput, UpdateSkillMatrixInput } = require('../schemas')
const { cacheMiddleware, invalidateCache } = require('@aerospace/shared-utils')

const router = Router()
router.use(authenticate)

router.get('/', requirePermission('TRAINING_SKILL_MATRIX_VIEW'), cacheMiddleware('training:skill-matrices', 60), trainingController.findAllSkillMatrices)
router.post('/', requirePermission('TRAINING_SKILL_MATRIX_CREATE'), validateZod(CreateSkillMatrixInput), invalidateCache('training:skill-matrices'), trainingController.createSkillMatrix)
router.get('/:id', requirePermission('TRAINING_SKILL_MATRIX_VIEW'), cacheMiddleware('training:skill-matrices', 120), trainingController.findSkillMatrixById)
router.put('/:id', requirePermission('TRAINING_SKILL_MATRIX_EDIT'), validateZod(UpdateSkillMatrixInput), invalidateCache('training:skill-matrices'), trainingController.updateSkillMatrix)
router.delete('/:id', requirePermission('TRAINING_SKILL_MATRIX_DELETE'), invalidateCache('training:skill-matrices'), trainingController.deleteSkillMatrix)

module.exports = router
