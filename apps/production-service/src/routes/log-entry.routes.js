const { Router } = require('express')
const { productionController } = require('../controllers')
const { authenticate, requirePermission, validateZod } = require('../middleware')
const { CreateLogEntryInput, UpdateLogEntryInput } = require('../schemas')

const router = Router()
router.use(authenticate)

router.get('/', requirePermission('PRODUCTION_LOG_ENTRY_VIEW'), productionController.findAllLogEntries)
router.post('/', requirePermission('PRODUCTION_LOG_ENTRY_CREATE'), validateZod(CreateLogEntryInput), productionController.createLogEntry)
router.get('/:id', requirePermission('PRODUCTION_LOG_ENTRY_VIEW'), productionController.findLogEntryById)
router.put('/:id', requirePermission('PRODUCTION_LOG_ENTRY_EDIT'), validateZod(UpdateLogEntryInput), productionController.updateLogEntry)
router.delete('/:id', requirePermission('PRODUCTION_LOG_ENTRY_DELETE'), productionController.deleteLogEntry)

module.exports = router
