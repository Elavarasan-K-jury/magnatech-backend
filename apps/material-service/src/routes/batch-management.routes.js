const { Router } = require('express')
const { materialController } = require('../controllers')
const { authenticate, requirePermission, validateZod } = require('../middleware')
const { CreateBatchInput, SplitBatchInput, UpdateBatchInput } = require('../schemas')

const router = Router()
router.use(authenticate)

router.get('/', requirePermission('BATCH_MANAGEMENT_VIEW'), materialController.findAllBatches)
router.post('/', requirePermission('BATCH_MANAGEMENT_CREATE'), validateZod(CreateBatchInput), materialController.createBatch)
router.post('/:id/split', requirePermission('BATCH_MANAGEMENT_EDIT'), validateZod(SplitBatchInput), materialController.splitBatch)
router.get('/options', materialController.getBatchOptions)
router.get('/:id', requirePermission('BATCH_MANAGEMENT_VIEW'), materialController.findBatchById)
router.put('/:id', requirePermission('BATCH_MANAGEMENT_EDIT'), validateZod(UpdateBatchInput), materialController.updateBatch)
router.patch('/:id/close', requirePermission('BATCH_MANAGEMENT_EDIT'), materialController.closeBatch)
router.delete('/:id', requirePermission('BATCH_MANAGEMENT_DELETE'), materialController.deleteBatch)

module.exports = router
