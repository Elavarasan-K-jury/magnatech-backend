const { Router } = require('express')
const { engineeringController } = require('../controllers')
const { authenticate, requirePermission, validateZod } = require('../middleware')
const { CreateBOMInput, UpdateBOMInput } = require('../schemas')
const { cacheMiddleware, invalidateCache } = require('@aerospace/shared-utils')

const router = Router()
router.use(authenticate)

router.get('/', requirePermission('ENGINEERING_BOM_VIEW'), cacheMiddleware('engineering:boms', 60), engineeringController.findAllBOMs)
router.post('/', requirePermission('ENGINEERING_BOM_CREATE'), validateZod(CreateBOMInput), invalidateCache('engineering:boms'), engineeringController.createBOM)
router.get('/options', engineeringController.getBOMOptions)
router.get('/:id', requirePermission('ENGINEERING_BOM_VIEW'), cacheMiddleware('engineering:boms', 120), engineeringController.findBOMById)
router.put('/:id', requirePermission('ENGINEERING_BOM_EDIT'), validateZod(UpdateBOMInput), invalidateCache('engineering:boms'), engineeringController.updateBOM)
router.post('/:id/activate', requirePermission('ENGINEERING_BOM_EDIT'), invalidateCache('engineering:boms'), engineeringController.activateBOMRevision)
router.delete('/:id', requirePermission('ENGINEERING_BOM_DELETE'), invalidateCache('engineering:boms'), engineeringController.deleteBOM)

module.exports = router
