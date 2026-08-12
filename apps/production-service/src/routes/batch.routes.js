const { Router } = require('express')
const { productionController } = require('../controllers')
const { authenticate, requirePermission, validateZod } = require('../middleware')
const { CreateBatchInput, UpdateBatchInput } = require('../schemas')

const router = Router()
router.use(authenticate)

router.get('/', requirePermission('BATCHMANAGEMENT_VIEW'), productionController.findAllBatches)
router.post('/', requirePermission('BATCHMANAGEMENT_CREATE'), validateZod(CreateBatchInput), productionController.createBatch)
router.get('/:id', requirePermission('BATCHMANAGEMENT_VIEW'), productionController.findBatchById)
router.put('/:id', requirePermission('BATCHMANAGEMENT_EDIT'), validateZod(UpdateBatchInput), productionController.updateBatch)
router.delete('/:id', requirePermission('BATCHMANAGEMENT_DELETE'), productionController.deleteBatch)

module.exports = router