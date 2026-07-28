const { Router } = require('express')
const { materialController } = require('../controllers')
const { authenticate, requirePermission } = require('../middleware')

const router = Router()
router.use(authenticate)

router.get('/', requirePermission('MATERIAL_ORDER_REGISTER_MANAGE'), materialController.findAllCustomers)
router.get('/:id', requirePermission('MATERIAL_ORDER_REGISTER_MANAGE'), materialController.findCustomerById)

module.exports = router
