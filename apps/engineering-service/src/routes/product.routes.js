const { Router } = require('express')
const { engineeringController } = require('../controllers')
const { authenticate, requirePermission, validateZod } = require('../middleware')
const { CreateProductInput, UpdateProductInput } = require('../schemas')

const router = Router()
router.use(authenticate)

router.get('/', requirePermission('ENGINEERING_PRODUCT_VIEW'), engineeringController.findAllProducts)
router.post('/', requirePermission('ENGINEERING_PRODUCT_CREATE'), validateZod(CreateProductInput), engineeringController.createProduct)
router.get('/:id', requirePermission('ENGINEERING_PRODUCT_VIEW'), engineeringController.findProductById)
router.put('/:id', requirePermission('ENGINEERING_PRODUCT_EDIT'), validateZod(UpdateProductInput), engineeringController.updateProduct)
router.delete('/:id', requirePermission('ENGINEERING_PRODUCT_DELETE'), engineeringController.deleteProduct)

module.exports = router
