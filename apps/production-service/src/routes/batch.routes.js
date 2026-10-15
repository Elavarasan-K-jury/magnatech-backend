const { Router } = require('express')
const { productionController } = require('../controllers')
const { authenticate, requirePermission, validateZod } = require('../middleware')
const { CreateBatchInput, UpdateBatchInput } = require('../schemas')
const { cacheMiddleware, invalidateCache } = require('@aerospace/shared-utils')

const router = Router()
router.use(authenticate)

router.get('/', requirePermission('BATCHMANAGEMENT_VIEW'), cacheMiddleware('production:batches', 60), productionController.findAllBatches)
router.post('/', requirePermission('BATCHMANAGEMENT_CREATE'), validateZod(CreateBatchInput), invalidateCache('production:batches'), productionController.createBatch)
router.get('/options', productionController.getBatchOptions)
router.get('/:id', requirePermission('BATCHMANAGEMENT_VIEW'), cacheMiddleware('production:batches', 120), productionController.findBatchById)
router.put('/:id', requirePermission('BATCHMANAGEMENT_EDIT'), validateZod(UpdateBatchInput), invalidateCache('production:batches'), productionController.updateBatch)
router.delete('/:id', requirePermission('BATCHMANAGEMENT_DELETE'), invalidateCache('production:batches'), productionController.deleteBatch)

module.exports = router