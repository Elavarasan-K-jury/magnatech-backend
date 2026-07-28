const { Router } = require('express')
const { salesController } = require('../controllers')
const { authenticate, requirePermission, validateZod } = require('../middleware')
const { CreateWorkOrderInput, UpdateWorkOrderInput } = require('../schemas')

const router = Router()
router.use(authenticate)

router.get('/', requirePermission('SALES_WORK_ORDER_VIEW'), salesController.findAllWorkOrders)
router.post('/', requirePermission('SALES_WORK_ORDER_CREATE'), validateZod(CreateWorkOrderInput), salesController.createWorkOrder)
router.get('/:id', requirePermission('SALES_WORK_ORDER_VIEW'), salesController.findWorkOrderById)
router.put('/:id', requirePermission('SALES_WORK_ORDER_EDIT'), validateZod(UpdateWorkOrderInput), salesController.updateWorkOrder)
router.delete('/:id', requirePermission('SALES_WORK_ORDER_DELETE'), salesController.deleteWorkOrder)

module.exports = router
