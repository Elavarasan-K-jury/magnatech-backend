const { Router } = require('express')
const { materialController } = require('../controllers')
const { authenticate, requirePermission, validateZod } = require('../middleware')
const { CreateVendorInput, UpdateVendorInput } = require('../schemas')

const router = Router()
router.use(authenticate)

router.get('/', requirePermission('VENDORS_VIEW'), materialController.findAllVendors)
router.post('/', requirePermission('VENDORS_CREATE'), validateZod(CreateVendorInput), materialController.createVendor)
router.get('/:id', requirePermission('VENDORS_VIEW'), materialController.findVendorById)
router.put('/:id', requirePermission('VENDORS_EDIT'), validateZod(UpdateVendorInput), materialController.updateVendor)
router.delete('/:id', requirePermission('VENDORS_DELETE'), materialController.deleteVendor)

module.exports = router
