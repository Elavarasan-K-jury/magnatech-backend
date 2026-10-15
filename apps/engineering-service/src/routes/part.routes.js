const { Router } = require('express')
const { engineeringController } = require('../controllers')
const { authenticate, requirePermission, validateZod } = require('../middleware')
const { CreatePartInput, UpdatePartInput } = require('../schemas')
const { cacheMiddleware, invalidateCache } = require('@aerospace/shared-utils')

const router = Router()
router.use(authenticate)

router.get('/', requirePermission('ENGINEERING_PART_VIEW'), cacheMiddleware('engineering:parts', 60), engineeringController.findAllParts)
router.post('/', requirePermission('ENGINEERING_PART_CREATE'), validateZod(CreatePartInput), invalidateCache('engineering:parts'), engineeringController.createPart)
router.get('/options', engineeringController.getPartOptions)
router.get('/:id', requirePermission('ENGINEERING_PART_VIEW'), cacheMiddleware('engineering:parts', 120), engineeringController.findPartById)
router.put('/:id', requirePermission('ENGINEERING_PART_EDIT'), validateZod(UpdatePartInput), invalidateCache('engineering:parts'), engineeringController.updatePart)
router.delete('/:id', requirePermission('ENGINEERING_PART_DELETE'), invalidateCache('engineering:parts'), engineeringController.deletePart)

module.exports = router
