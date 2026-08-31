const { Router } = require('express')
const { productionController } = require('../controllers')
const { authenticate, requirePermission, validateZod } = require('../middleware')
const { CreateLogEntryInput, UpdateLogEntryInput } = require('../schemas')
const { cacheMiddleware, invalidateCache } = require('@aerospace/shared-utils')

const router = Router()
router.use(authenticate)

router.get('/', requirePermission('PRODUCTION_LOG_ENTRY_VIEW'), cacheMiddleware('production:log-entries', 60), productionController.findAllLogEntries)
router.post('/', requirePermission('PRODUCTION_LOG_ENTRY_CREATE'), validateZod(CreateLogEntryInput), invalidateCache('production:log-entries'), productionController.createLogEntry)
router.get('/:id', requirePermission('PRODUCTION_LOG_ENTRY_VIEW'), cacheMiddleware('production:log-entries', 120), productionController.findLogEntryById)
router.put('/:id', requirePermission('PRODUCTION_LOG_ENTRY_EDIT'), validateZod(UpdateLogEntryInput), invalidateCache('production:log-entries'), productionController.updateLogEntry)
router.delete('/:id', requirePermission('PRODUCTION_LOG_ENTRY_DELETE'), invalidateCache('production:log-entries'), productionController.deleteLogEntry)

module.exports = router
