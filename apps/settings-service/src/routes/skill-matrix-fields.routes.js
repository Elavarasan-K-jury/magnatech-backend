const { Router } = require('express')
const { settingsController } = require('../controllers')
const { authenticate, requirePermission, validateZod } = require('../middleware')
const { CreateSkillMatrixFieldInput, UpdateSkillMatrixFieldInput } = require('../schemas')
const { cacheMiddleware, invalidateCache } = require('@aerospace/shared-utils')

const router = Router()
router.use(authenticate)

router.get('/', requirePermission('SETTINGS_SKILL_MATRIX_FIELD_VIEW'), cacheMiddleware('settings:skill-matrix-fields', 60), settingsController.findAllSkillMatrixFields)
router.post('/', requirePermission('SETTINGS_SKILL_MATRIX_FIELD_MANAGE'), validateZod(CreateSkillMatrixFieldInput), invalidateCache('settings:skill-matrix-fields'), settingsController.createSkillMatrixField)
router.get('/options', settingsController.getOptions)
router.get('/:id', requirePermission('SETTINGS_SKILL_MATRIX_FIELD_VIEW'), cacheMiddleware('settings:skill-matrix-fields', 120), settingsController.findSkillMatrixFieldById)
router.put('/:id', requirePermission('SETTINGS_SKILL_MATRIX_FIELD_MANAGE'), validateZod(UpdateSkillMatrixFieldInput), invalidateCache('settings:skill-matrix-fields'), settingsController.updateSkillMatrixField)
router.delete('/:id', requirePermission('SETTINGS_SKILL_MATRIX_FIELD_MANAGE'), invalidateCache('settings:skill-matrix-fields'), settingsController.deleteSkillMatrixField)

module.exports = router
