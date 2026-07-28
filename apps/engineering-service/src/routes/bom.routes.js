const { Router } = require('express')
const { engineeringController } = require('../controllers')
const { authenticate, requirePermission, validateZod } = require('../middleware')
const { CreateBOMInput, UpdateBOMInput } = require('../schemas')

const router = Router()
router.use(authenticate)

router.get('/', requirePermission('ENGINEERING_BOM_VIEW'), engineeringController.findAllBOMs)
router.post('/', requirePermission('ENGINEERING_BOM_CREATE'), validateZod(CreateBOMInput), engineeringController.createBOM)
router.get('/:id', requirePermission('ENGINEERING_BOM_VIEW'), engineeringController.findBOMById)
router.put('/:id', requirePermission('ENGINEERING_BOM_EDIT'), validateZod(UpdateBOMInput), engineeringController.updateBOM)
router.delete('/:id', requirePermission('ENGINEERING_BOM_DELETE'), engineeringController.deleteBOM)

module.exports = router
