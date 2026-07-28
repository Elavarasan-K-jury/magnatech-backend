const { Router } = require('express')
const { materialController } = require('../controllers')
const { authenticate, requirePermission, validateZod } = require('../middleware')
const { CreateRejectionReturnInput, UpdateRejectionReturnInput } = require('../schemas')

const router = Router()
router.use(authenticate)

router.get('/', requirePermission('REJECTION_RETURNS_VIEW'), materialController.findAllRejectionReturns)
router.post('/', requirePermission('REJECTION_RETURNS_CREATE'), validateZod(CreateRejectionReturnInput), materialController.createRejectionReturn)
router.get('/:id', requirePermission('REJECTION_RETURNS_VIEW'), materialController.findRejectionReturnById)
router.put('/:id', requirePermission('REJECTION_RETURNS_EDIT'), validateZod(UpdateRejectionReturnInput), materialController.updateRejectionReturn)
router.delete('/:id', requirePermission('REJECTION_RETURNS_DELETE'), materialController.deleteRejectionReturn)

module.exports = router
