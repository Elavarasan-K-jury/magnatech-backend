const { Router } = require('express')
const { materialController } = require('../controllers')
const { authenticate, requirePermission, validateZod } = require('../middleware')
const { CreateMaterialInwardInput, UpdateMaterialInwardInput } = require('../schemas')
const { cacheMiddleware, invalidateCache } = require('@aerospace/shared-utils')

const router = Router()
router.use(authenticate)

router.get('/', requirePermission('MATERIAL_INWARD_VIEW'), cacheMiddleware('material:material-inward', 60), materialController.findAllMaterialInward)
router.post('/', requirePermission('MATERIAL_INWARD_CREATE'), validateZod(CreateMaterialInwardInput), invalidateCache('material:material-inward'), materialController.createMaterialInward)
router.get('/:id', requirePermission('MATERIAL_INWARD_VIEW'), cacheMiddleware('material:material-inward', 120), materialController.findMaterialInwardById)
router.put('/:id', requirePermission('MATERIAL_INWARD_EDIT'), validateZod(UpdateMaterialInwardInput), invalidateCache('material:material-inward'), materialController.updateMaterialInward)
router.patch('/:id/close', requirePermission('MATERIAL_INWARD_EDIT'), invalidateCache('material:material-inward'), materialController.closeMaterialInward)
router.delete('/:id', requirePermission('MATERIAL_INWARD_DELETE'), invalidateCache('material:material-inward'), materialController.deleteMaterialInward)

module.exports = router
