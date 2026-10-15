const { Router } = require('express')
const { trainingController } = require('../controllers')
const { authenticate, requirePermission, validateZod } = require('../middleware')
const { CreateTrainingItemInput, UpdateTrainingItemInput } = require('../schemas')
const { cacheMiddleware, invalidateCache } = require('@aerospace/shared-utils')

const router = Router()
router.use(authenticate)

router.get('/', requirePermission('TRAINING_ITEM_VIEW'), cacheMiddleware('training:items', 60), trainingController.findAllItems)
router.post('/', requirePermission('TRAINING_ITEM_CREATE'), validateZod(CreateTrainingItemInput), invalidateCache('training:items'), trainingController.createItem)
router.get('/options', trainingController.getItemOptions)
router.get('/:id', requirePermission('TRAINING_ITEM_VIEW'), cacheMiddleware('training:items', 120), trainingController.findItemById)
router.put('/:id', requirePermission('TRAINING_ITEM_EDIT'), validateZod(UpdateTrainingItemInput), invalidateCache('training:items'), trainingController.updateItem)
router.delete('/:id', requirePermission('TRAINING_ITEM_DELETE'), invalidateCache('training:items'), trainingController.deleteItem)

module.exports = router
