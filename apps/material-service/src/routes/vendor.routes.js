const { Router } = require('express')
const { materialController } = require('../controllers')
const { authenticate, requirePermission, validateZod } = require('../middleware')
const { CreateVendorInput, UpdateVendorInput } = require('../schemas')
const { cacheMiddleware, invalidateCache } = require('@aerospace/shared-utils')

const router = Router()
router.use(authenticate)

router.get('/', requirePermission('VENDORS_VIEW'), cacheMiddleware('material:vendors', 60), materialController.findAllVendors)
router.post('/', requirePermission('VENDORS_CREATE'), validateZod(CreateVendorInput), invalidateCache('material:vendors'), materialController.createVendor)
router.get('/options', materialController.getVendorOptions)
router.get('/:id', requirePermission('VENDORS_VIEW'), cacheMiddleware('material:vendors', 120), materialController.findVendorById)
router.put('/:id', requirePermission('VENDORS_EDIT'), validateZod(UpdateVendorInput), invalidateCache('material:vendors'), materialController.updateVendor)
router.delete('/:id', requirePermission('VENDORS_DELETE'), invalidateCache('material:vendors'), materialController.deleteVendor)

module.exports = router
