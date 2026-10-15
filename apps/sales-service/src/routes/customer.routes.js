const { Router } = require('express')
const { salesController } = require('../controllers')
const { authenticate, requirePermission, validateZod } = require('../middleware')
const { CreateSalesCustomerInput, UpdateSalesCustomerInput } = require('../schemas')
const { cacheMiddleware, invalidateCache } = require('@aerospace/shared-utils')

const router = Router()
router.use(authenticate)

router.get('/', requirePermission('SALES_CUSTOMER_VIEW'), cacheMiddleware('sales:customers', 60), salesController.findAllCustomers)
router.post('/', requirePermission('SALES_CUSTOMER_CREATE'), validateZod(CreateSalesCustomerInput), invalidateCache('sales:customers'), salesController.createCustomer)
router.get('/options', salesController.getCustomerOptions)
router.get('/:id', requirePermission('SALES_CUSTOMER_VIEW'), cacheMiddleware('sales:customers', 120), salesController.findCustomerById)
router.put('/:id', requirePermission('SALES_CUSTOMER_EDIT'), validateZod(UpdateSalesCustomerInput), invalidateCache('sales:customers'), salesController.updateCustomer)
router.delete('/:id', requirePermission('SALES_CUSTOMER_DELETE'), invalidateCache('sales:customers'), salesController.deleteCustomer)

module.exports = router
