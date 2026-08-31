const { Router } = require('express')
const { qualityController } = require('../controllers')
const { authenticate, requirePermission, validateZod } = require('../middleware')
const { CreateNCRInput, UpdateNCRInput } = require('../schemas')
const { cacheMiddleware, invalidateCache } = require('@aerospace/shared-utils')

const router = Router()
router.use(authenticate)

router.get('/', requirePermission('QUALITY_NCR_VIEW'), cacheMiddleware('quality:ncrs', 60), qualityController.findAllNCRs)
router.get('/next-id', requirePermission('QUALITY_NCR_VIEW'), qualityController.getNextNCRId)
router.post('/', requirePermission('QUALITY_NCR_CREATE'), validateZod(CreateNCRInput), invalidateCache('quality:ncrs'), qualityController.createNCR)
router.get('/:id', requirePermission('QUALITY_NCR_VIEW'), cacheMiddleware('quality:ncrs', 120), qualityController.findNCRById)
router.put('/:id', requirePermission('QUALITY_NCR_EDIT'), validateZod(UpdateNCRInput), invalidateCache('quality:ncrs'), qualityController.updateNCR)
router.delete('/:id', requirePermission('QUALITY_NCR_DELETE'), invalidateCache('quality:ncrs'), qualityController.deleteNCR)

module.exports = router
