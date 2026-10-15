const { Router } = require('express')
const { materialController } = require('../controllers')
const { authenticate, requirePermission, validateZod } = require('../middleware')
const { CreateLocationInput, UpdateLocationInput } = require('../schemas')
const { cacheMiddleware, invalidateCache } = require('@aerospace/shared-utils')

const router = Router()
router.use(authenticate)

router.get('/', requirePermission('MATERIAL_STOCK_REGISTER_VIEW'), cacheMiddleware('material:locations', 60), materialController.findAllLocations)
router.post('/', requirePermission('MATERIAL_STOCK_REGISTER_CREATE'), validateZod(CreateLocationInput), invalidateCache('material:locations'), materialController.createLocation)
router.get('/options', materialController.getLocationOptions)
router.get('/:id', requirePermission('MATERIAL_STOCK_REGISTER_VIEW'), materialController.findLocationById)
router.put('/:id', requirePermission('MATERIAL_STOCK_REGISTER_EDIT'), validateZod(UpdateLocationInput), invalidateCache('material:locations'), materialController.updateLocation)
router.delete('/:id', requirePermission('MATERIAL_STOCK_REGISTER_DELETE'), invalidateCache('material:locations'), materialController.deleteLocation)

module.exports = router
