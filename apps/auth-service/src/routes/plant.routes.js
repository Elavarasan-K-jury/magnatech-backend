const { Router } = require('express')
const { plantController } = require('../controllers')
const { authenticate, requireRole, requireMultiLevelOrg, validateZod } = require('../middleware')
const { invalidateCache } = require('@aerospace/shared-utils')
const { CreatePlantInput, UpdatePlantInput } = require('../schemas')

const router = Router()

router.use(authenticate)
router.get('/options', plantController.getOptions)

router.use(requireMultiLevelOrg)
router.use(requireRole('system-admin'))
router.get('/', plantController.findAll)
router.post('/', validateZod(CreatePlantInput), invalidateCache('auth:users'), plantController.create)
router.get('/:id', plantController.findById)
router.put('/:id', validateZod(UpdatePlantInput), invalidateCache('auth:users'), plantController.update)
router.delete('/:id', invalidateCache('auth:users'), plantController.delete)
router.patch('/:id/status', invalidateCache('auth:users'), plantController.toggleStatus)

module.exports = router
