const { Router } = require('express')
const { internalController, internalAuth } = require('../controllers/internal.controller')

const router = Router()

router.use(internalAuth)

router.get('/storage-config/active', internalController.getActiveStorageConfig)
router.get('/check-permission', internalController.checkPermission)
router.get('/users/:id', internalController.findUserById)

module.exports = router