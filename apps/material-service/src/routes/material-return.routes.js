const { Router } = require('express')
const { materialController } = require('../controllers')
const { authenticate, requirePermission, validateZod } = require('../middleware')
const { CreateMaterialReturnInput, UpdateMaterialReturnInput } = require('../schemas')
const { cacheMiddleware, invalidateCache } = require('@aerospace/shared-utils')

const router = Router()
router.use(authenticate)

router.get('/', requirePermission('MATERIAL_RETURNS_VIEW'), cacheMiddleware('material:material-returns', 60), materialController.findAllMaterialReturns)
router.post('/', requirePermission('MATERIAL_RETURNS_CREATE'), validateZod(CreateMaterialReturnInput), invalidateCache('material:material-returns'), invalidateCache('material:stock-register'), materialController.createMaterialReturn)
router.post('/:id/submit', requirePermission('MATERIAL_RETURNS_EDIT'), invalidateCache('material:material-returns'), invalidateCache('material:stock-register'), materialController.submitMaterialReturn)
router.get('/:id', requirePermission('MATERIAL_RETURNS_VIEW'), cacheMiddleware('material:material-returns', 120), materialController.findMaterialReturnById)
router.put('/:id', requirePermission('MATERIAL_RETURNS_EDIT'), validateZod(UpdateMaterialReturnInput), invalidateCache('material:material-returns'), invalidateCache('material:stock-register'), materialController.updateMaterialReturn)
router.delete('/:id', requirePermission('MATERIAL_RETURNS_DELETE'), invalidateCache('material:material-returns'), invalidateCache('material:stock-register'), materialController.deleteMaterialReturn)

module.exports = router