const { Router } = require('express')
const { settingsController } = require('../controllers')
const { authenticate, requirePermission, validateZod } = require('../middleware')
const { CreateCustomerSegmentInput, UpdateCustomerSegmentInput } = require('../schemas')
const { cacheMiddleware, invalidateCache } = require('@aerospace/shared-utils')

const router = Router()
router.use(authenticate)

router.get('/', cacheMiddleware('settings:customer-segments', 300), settingsController.findAllCustomerSegments)
router.post('/', requirePermission('SETTINGS_CUSTOMER_SEGMENT_MANAGE'), validateZod(CreateCustomerSegmentInput), invalidateCache('settings:customer-segments'), settingsController.createCustomerSegment)
router.get('/:id', cacheMiddleware('settings:customer-segments', 300), settingsController.findCustomerSegmentById)
router.put('/:id', requirePermission('SETTINGS_CUSTOMER_SEGMENT_MANAGE'), validateZod(UpdateCustomerSegmentInput), invalidateCache('settings:customer-segments'), settingsController.updateCustomerSegment)
router.delete('/:id', requirePermission('SETTINGS_CUSTOMER_SEGMENT_MANAGE'), invalidateCache('settings:customer-segments'), settingsController.deleteCustomerSegment)

module.exports = router