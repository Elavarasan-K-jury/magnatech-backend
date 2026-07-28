const { Router } = require('express')
const { engineeringController } = require('../controllers')
const { authenticate, requirePermission, validateZod } = require('../middleware')
const { CreatePartInput, UpdatePartInput } = require('../schemas')

const router = Router()
router.use(authenticate)

router.get('/', requirePermission('ENGINEERING_PART_VIEW'), engineeringController.findAllParts)
router.post('/', requirePermission('ENGINEERING_PART_CREATE'), validateZod(CreatePartInput), engineeringController.createPart)
router.get('/:id', requirePermission('ENGINEERING_PART_VIEW'), engineeringController.findPartById)
router.put('/:id', requirePermission('ENGINEERING_PART_EDIT'), validateZod(UpdatePartInput), engineeringController.updatePart)
router.delete('/:id', requirePermission('ENGINEERING_PART_DELETE'), engineeringController.deletePart)

module.exports = router
