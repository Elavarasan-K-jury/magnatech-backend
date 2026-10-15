const { Router } = require('express')
const { productionController } = require('../controllers')
const { authenticate, requirePermission, validateZod } = require('../middleware')
const { CreateFixtureDetailInput, UpdateFixtureDetailInput } = require('../schemas')
const { cacheMiddleware, invalidateCache } = require('@aerospace/shared-utils')

const router = Router()
router.use(authenticate)

router.get('/', requirePermission('PRODUCTION_FIXTURE_DETAIL_VIEW'), cacheMiddleware('production:fixture-details', 60), productionController.findAllFixtureDetails)
router.post('/', requirePermission('PRODUCTION_FIXTURE_DETAIL_CREATE'), validateZod(CreateFixtureDetailInput), invalidateCache('production:fixture-details'), productionController.createFixtureDetail)
router.get('/options', productionController.getFixtureDetailOptions)
router.get('/:id', requirePermission('PRODUCTION_FIXTURE_DETAIL_VIEW'), cacheMiddleware('production:fixture-details', 120), productionController.findFixtureDetailById)
router.put('/:id', requirePermission('PRODUCTION_FIXTURE_DETAIL_EDIT'), validateZod(UpdateFixtureDetailInput), invalidateCache('production:fixture-details'), productionController.updateFixtureDetail)
router.delete('/:id', requirePermission('PRODUCTION_FIXTURE_DETAIL_DELETE'), invalidateCache('production:fixture-details'), productionController.deleteFixtureDetail)

module.exports = router
