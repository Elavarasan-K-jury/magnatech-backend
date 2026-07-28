const { Router } = require('express')
const { materialController } = require('../controllers')
const { authenticate, requirePermission, validateZod } = require('../middleware')
const { CreateInventoryAllocationInput, UpdateInventoryAllocationInput } = require('../schemas')

const router = Router()
router.use(authenticate)

router.get('/', requirePermission('INVENTORY_ALLOCATION_VIEW'), materialController.findAllInventoryAllocations)
router.post('/', requirePermission('INVENTORY_ALLOCATION_CREATE'), validateZod(CreateInventoryAllocationInput), materialController.createInventoryAllocation)
router.get('/:id', requirePermission('INVENTORY_ALLOCATION_VIEW'), materialController.findInventoryAllocationById)
router.put('/:id', requirePermission('INVENTORY_ALLOCATION_EDIT'), validateZod(UpdateInventoryAllocationInput), materialController.updateInventoryAllocation)
router.delete('/:id', requirePermission('INVENTORY_ALLOCATION_DELETE'), materialController.deleteInventoryAllocation)

module.exports = router
