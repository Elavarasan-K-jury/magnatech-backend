const { Router } = require('express')
const { salesController } = require('../controllers')
const { authenticate, requirePermission, validateZod } = require('../middleware')
const { CreateWorkOrderInput, UpdateWorkOrderInput } = require('../schemas')
const { cacheMiddleware, invalidateCache } = require('@aerospace/shared-utils')

const router = Router()
router.use(authenticate)

router.get('/', requirePermission('SALES_WORK_ORDER_VIEW'), cacheMiddleware('sales:work-orders', 60), salesController.findAllWorkOrders)
router.post('/', requirePermission('SALES_WORK_ORDER_CREATE'), validateZod(CreateWorkOrderInput), invalidateCache('sales:work-orders'), salesController.createWorkOrder)
router.get('/options', salesController.getWorkOrderOptions)
router.get('/:id', requirePermission('SALES_WORK_ORDER_VIEW'), cacheMiddleware('sales:work-orders', 120), salesController.findWorkOrderById)
router.put('/:id', requirePermission('SALES_WORK_ORDER_EDIT'), validateZod(UpdateWorkOrderInput), invalidateCache('sales:work-orders'), salesController.updateWorkOrder)
router.delete('/:id', requirePermission('SALES_WORK_ORDER_DELETE'), invalidateCache('sales:work-orders'), salesController.deleteWorkOrder)

module.exports = router
