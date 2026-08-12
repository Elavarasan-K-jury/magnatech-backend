const { Router } = require('express')
const { settingsController } = require('../controllers')
const { authenticate, requirePermission, validateZod } = require('../middleware')
const { CreateCustomerSegmentInput, UpdateCustomerSegmentInput } = require('../schemas')

const router = Router()
router.use(authenticate)

router.get('/', settingsController.findAllCustomerSegments)
router.post('/', requirePermission('SETTINGS_CUSTOMER_SEGMENT_MANAGE'), validateZod(CreateCustomerSegmentInput), settingsController.createCustomerSegment)
router.get('/:id', settingsController.findCustomerSegmentById)
router.put('/:id', requirePermission('SETTINGS_CUSTOMER_SEGMENT_MANAGE'), validateZod(UpdateCustomerSegmentInput), settingsController.updateCustomerSegment)
router.delete('/:id', requirePermission('SETTINGS_CUSTOMER_SEGMENT_MANAGE'), settingsController.deleteCustomerSegment)

module.exports = router