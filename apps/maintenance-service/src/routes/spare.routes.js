const { Router } = require('express')
const { maintenanceController } = require('../controllers')
const { authenticate, requirePermission, validateZod } = require('../middleware')
const { CreateSpareInput, UpdateSpareInput } = require('../schemas')
const { cacheMiddleware, invalidateCache } = require('@aerospace/shared-utils')

const router = Router()
router.use(authenticate)

router.get('/', requirePermission('MAINTENANCE_SPARE_VIEW'), cacheMiddleware('maintenance:spares', 60), maintenanceController.findAllSpares)
router.post('/', requirePermission('MAINTENANCE_SPARE_CREATE'), validateZod(CreateSpareInput), invalidateCache('maintenance:spares'), maintenanceController.createSpare)
router.get('/options', maintenanceController.getSpareOptions)
router.get('/:id', requirePermission('MAINTENANCE_SPARE_VIEW'), cacheMiddleware('maintenance:spares', 120), maintenanceController.findSpareById)
router.put('/:id', requirePermission('MAINTENANCE_SPARE_EDIT'), validateZod(UpdateSpareInput), invalidateCache('maintenance:spares'), maintenanceController.updateSpare)
router.delete('/:id', requirePermission('MAINTENANCE_SPARE_DELETE'), invalidateCache('maintenance:spares'), maintenanceController.deleteSpare)

module.exports = router
