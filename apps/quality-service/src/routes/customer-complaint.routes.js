const { Router } = require('express')
const { qualityController } = require('../controllers')
const { authenticate, requirePermission, validateZod } = require('../middleware')
const { CreateCustomerComplaintInput, UpdateCustomerComplaintInput } = require('../schemas')

const router = Router()
router.use(authenticate)

router.get('/', requirePermission('QUALITY_CUSTOMER_COMPLAINT_VIEW'), qualityController.findAllCustomerComplaints)
router.get('/next-id', requirePermission('QUALITY_CUSTOMER_COMPLAINT_VIEW'), qualityController.getNextComplaintNumber)
router.post('/', requirePermission('QUALITY_CUSTOMER_COMPLAINT_CREATE'), validateZod(CreateCustomerComplaintInput), qualityController.createCustomerComplaint)
router.get('/:id', requirePermission('QUALITY_CUSTOMER_COMPLAINT_VIEW'), qualityController.findCustomerComplaintById)
router.put('/:id', requirePermission('QUALITY_CUSTOMER_COMPLAINT_EDIT'), validateZod(UpdateCustomerComplaintInput), qualityController.updateCustomerComplaint)
router.delete('/:id', requirePermission('QUALITY_CUSTOMER_COMPLAINT_DELETE'), qualityController.deleteCustomerComplaint)
router.post('/:id/escalate-to-ncr', requirePermission('QUALITY_CUSTOMER_COMPLAINT_EDIT'), qualityController.escalateComplaintToNCR)

module.exports = router
