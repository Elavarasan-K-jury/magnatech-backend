const { Router } = require('express')
const { requireSuperAdmin } = require('../middleware')
const dataWipeController = require('../controllers/dataWipe.controller')

const router = Router()
router.use(requireSuperAdmin)
router.get('/', dataWipeController.getStatus)
router.post('/', dataWipeController.wipe)
router.post('/revert', dataWipeController.revert)

module.exports = router
