const { Router } = require('express')
const { engineeringController } = require('../controllers')
const { authenticate, requirePermission, validateZod } = require('../middleware')
const { CreateProcessDetailInput, UpdateProcessDetailInput } = require('../schemas')
const { cacheMiddleware, invalidateCache } = require('@aerospace/shared-utils')

const router = Router()
router.use(authenticate)

router.get('/', requirePermission('ENGINEERING_PROCESS_DETAIL_VIEW'), cacheMiddleware('engineering:process-details', 60), engineeringController.findAllProcessDetails)
router.post('/', requirePermission('ENGINEERING_PROCESS_DETAIL_CREATE'), validateZod(CreateProcessDetailInput), invalidateCache('engineering:process-details'), engineeringController.createProcessDetail)
router.get('/options', engineeringController.getProcessDetailOptions)
router.get('/:id', requirePermission('ENGINEERING_PROCESS_DETAIL_VIEW'), cacheMiddleware('engineering:process-details', 120), engineeringController.findProcessDetailById)
router.put('/:id', requirePermission('ENGINEERING_PROCESS_DETAIL_EDIT'), validateZod(UpdateProcessDetailInput), invalidateCache('engineering:process-details'), engineeringController.updateProcessDetail)
router.delete('/:id', requirePermission('ENGINEERING_PROCESS_DETAIL_DELETE'), invalidateCache('engineering:process-details'), engineeringController.deleteProcessDetail)

module.exports = router
