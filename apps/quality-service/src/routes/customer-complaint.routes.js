const { Router } = require('express')
const { qualityController } = require('../controllers')
const { authenticate, requirePermission, validateZod } = require('../middleware')
const { CreateCustomerComplaintInput, UpdateCustomerComplaintInput, CreatePreventiveActionInput, UpdatePreventiveActionInput } = require('../schemas')
const { cacheMiddleware, invalidateCache } = require('@aerospace/shared-utils')

const router = Router()
router.use(authenticate)

router.get('/', requirePermission('QUALITY_CUSTOMER_COMPLAINT_VIEW'), cacheMiddleware('quality:complaints', 60), qualityController.findAllCustomerComplaints)
router.get('/next-id', requirePermission('QUALITY_CUSTOMER_COMPLAINT_VIEW'), qualityController.getNextComplaintNumber)
router.post('/', requirePermission('QUALITY_CUSTOMER_COMPLAINT_CREATE'), validateZod(CreateCustomerComplaintInput), invalidateCache('quality:complaints'), qualityController.createCustomerComplaint)
router.get('/:id', requirePermission('QUALITY_CUSTOMER_COMPLAINT_VIEW'), cacheMiddleware('quality:complaints', 120), qualityController.findCustomerComplaintById)
router.put('/:id', requirePermission('QUALITY_CUSTOMER_COMPLAINT_EDIT'), validateZod(UpdateCustomerComplaintInput), invalidateCache('quality:complaints'), qualityController.updateCustomerComplaint)
router.delete('/:id', requirePermission('QUALITY_CUSTOMER_COMPLAINT_DELETE'), invalidateCache('quality:complaints'), qualityController.deleteCustomerComplaint)
router.post('/:id/escalate-to-ncr', requirePermission('QUALITY_CUSTOMER_COMPLAINT_EDIT'), invalidateCache('quality:complaints'), qualityController.escalateComplaintToNCR)

// Preventive Action endpoints
router.post('/:id/preventive-actions', requirePermission('QUALITY_CUSTOMER_COMPLAINT_EDIT'), validateZod(CreatePreventiveActionInput), qualityController.addComplaintPreventiveAction)
router.put('/:id/preventive-actions/:actionId', requirePermission('QUALITY_CUSTOMER_COMPLAINT_EDIT'), validateZod(UpdatePreventiveActionInput), qualityController.updateComplaintPreventiveAction)
router.delete('/:id/preventive-actions/:actionId', requirePermission('QUALITY_CUSTOMER_COMPLAINT_EDIT'), qualityController.deleteComplaintPreventiveAction)

module.exports = router
