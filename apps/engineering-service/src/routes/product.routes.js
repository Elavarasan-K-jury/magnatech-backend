const { Router } = require('express')
const { engineeringController } = require('../controllers')
const { authenticate, requirePermission, validateZod } = require('../middleware')
const { CreateProductInput, UpdateProductInput } = require('../schemas')
const { cacheMiddleware, invalidateCache } = require('@aerospace/shared-utils')

const router = Router()
router.use(authenticate)

router.get('/', requirePermission('ENGINEERING_PRODUCT_VIEW'), cacheMiddleware('engineering:products', 60), engineeringController.findAllProducts)
router.post('/', requirePermission('ENGINEERING_PRODUCT_CREATE'), validateZod(CreateProductInput), invalidateCache('engineering:products'), engineeringController.createProduct)
router.get('/options', engineeringController.getProductOptions)
router.get('/:id', requirePermission('ENGINEERING_PRODUCT_VIEW'), cacheMiddleware('engineering:products', 120), engineeringController.findProductById)
router.put('/:id', requirePermission('ENGINEERING_PRODUCT_EDIT'), validateZod(UpdateProductInput), invalidateCache('engineering:products'), engineeringController.updateProduct)
router.post('/:id/activate', requirePermission('ENGINEERING_PRODUCT_EDIT'), invalidateCache('engineering:products'), engineeringController.activateProductRevision)
router.delete('/:id', requirePermission('ENGINEERING_PRODUCT_DELETE'), invalidateCache('engineering:products'), engineeringController.deleteProduct)

module.exports = router
