const { Router } = require('express')
const { qualityController } = require('../controllers')
const { authenticate, requirePermission, validateZod } = require('../middleware')
const { CreateNCRInput, UpdateNCRInput } = require('../schemas')

const router = Router()
router.use(authenticate)

router.get('/', requirePermission('QUALITY_NCR_VIEW'), qualityController.findAllNCRs)
router.get('/next-id', requirePermission('QUALITY_NCR_VIEW'), qualityController.getNextNCRId)
router.post('/', requirePermission('QUALITY_NCR_CREATE'), validateZod(CreateNCRInput), qualityController.createNCR)
router.get('/:id', requirePermission('QUALITY_NCR_VIEW'), qualityController.findNCRById)
router.put('/:id', requirePermission('QUALITY_NCR_EDIT'), validateZod(UpdateNCRInput), qualityController.updateNCR)
router.delete('/:id', requirePermission('QUALITY_NCR_DELETE'), qualityController.deleteNCR)

module.exports = router
