const { Router } = require('express')
const { productionController } = require('../controllers')
const { authenticate, requirePermission, validateZod } = require('../middleware')
const { CreateFixtureDetailInput, UpdateFixtureDetailInput } = require('../schemas')

const router = Router()
router.use(authenticate)

router.get('/', requirePermission('PRODUCTION_FIXTURE_DETAIL_VIEW'), productionController.findAllFixtureDetails)
router.post('/', requirePermission('PRODUCTION_FIXTURE_DETAIL_CREATE'), validateZod(CreateFixtureDetailInput), productionController.createFixtureDetail)
router.get('/:id', requirePermission('PRODUCTION_FIXTURE_DETAIL_VIEW'), productionController.findFixtureDetailById)
router.put('/:id', requirePermission('PRODUCTION_FIXTURE_DETAIL_EDIT'), validateZod(UpdateFixtureDetailInput), productionController.updateFixtureDetail)
router.delete('/:id', requirePermission('PRODUCTION_FIXTURE_DETAIL_DELETE'), productionController.deleteFixtureDetail)

module.exports = router
