const { Router } = require('express')
const { trainingController } = require('../controllers')
const { authenticate, requirePermission, validateZod } = require('../middleware')
const { CreateTrainingCategoryInput, UpdateTrainingCategoryInput } = require('../schemas')
const { cacheMiddleware, invalidateCache } = require('@aerospace/shared-utils')

const router = Router()
router.use(authenticate)

router.get('/', requirePermission('TRAINING_CATEGORY_VIEW'), cacheMiddleware('training:categories', 60), trainingController.findAllCategories)
router.post('/', requirePermission('TRAINING_CATEGORY_CREATE'), validateZod(CreateTrainingCategoryInput), invalidateCache('training:categories'), trainingController.createCategory)
router.get('/options', trainingController.getCategoryOptions)
router.get('/:id', requirePermission('TRAINING_CATEGORY_VIEW'), cacheMiddleware('training:categories', 120), trainingController.findCategoryById)
router.put('/:id', requirePermission('TRAINING_CATEGORY_EDIT'), validateZod(UpdateTrainingCategoryInput), invalidateCache('training:categories'), trainingController.updateCategory)
router.delete('/:id', requirePermission('TRAINING_CATEGORY_DELETE'), invalidateCache('training:categories'), trainingController.deleteCategory)

module.exports = router
