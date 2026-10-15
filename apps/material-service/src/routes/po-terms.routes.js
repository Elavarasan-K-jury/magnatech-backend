const { Router } = require('express')
const { materialController } = require('../controllers')
const { authenticate, requirePermission, validateZod } = require('../middleware')
const { CreatePOTermInput, UpdatePOTermInput } = require('../schemas')

const router = Router()
router.use(authenticate)

router.get('/', requirePermission('MATERIAL_PO_MANAGE'), materialController.findAllPOTerms)
router.get('/options', materialController.getPOTermOptions)
router.post('/', requirePermission('MATERIAL_PO_MANAGE'), validateZod(CreatePOTermInput), materialController.createPOTerm)
router.put('/:id', requirePermission('MATERIAL_PO_MANAGE'), validateZod(UpdatePOTermInput), materialController.updatePOTerm)

module.exports = router
