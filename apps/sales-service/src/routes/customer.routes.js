const { Router } = require('express')
const { salesController } = require('../controllers')
const { authenticate, requirePermission, validateZod } = require('../middleware')
const { CreateSalesCustomerInput, UpdateSalesCustomerInput } = require('../schemas')

const router = Router()
router.use(authenticate)

router.get('/', requirePermission('SALES_CUSTOMER_VIEW'), salesController.findAllCustomers)
router.post('/', requirePermission('SALES_CUSTOMER_CREATE'), validateZod(CreateSalesCustomerInput), salesController.createCustomer)
router.get('/:id', requirePermission('SALES_CUSTOMER_VIEW'), salesController.findCustomerById)
router.put('/:id', requirePermission('SALES_CUSTOMER_EDIT'), validateZod(UpdateSalesCustomerInput), salesController.updateCustomer)
router.delete('/:id', requirePermission('SALES_CUSTOMER_DELETE'), salesController.deleteCustomer)

module.exports = router
