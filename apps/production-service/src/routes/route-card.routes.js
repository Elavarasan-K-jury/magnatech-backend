const { Router } = require('express')
const { productionController } = require('../controllers')
const { authenticate, requirePermission, validateZod } = require('../middleware')
const { SaveRouteCardInput, UpdateSaveRouteCardInput, CreateRouteCardLineInput, UpdateRouteCardLineInput } = require('../schemas')

const router = Router()
router.use(authenticate)

router.get('/', requirePermission('PRODUCTION_ROUTE_CARD_VIEW'), productionController.findAllRouteCards)
router.post('/', requirePermission('PRODUCTION_ROUTE_CARD_CREATE'), validateZod(SaveRouteCardInput), productionController.createRouteCard)
router.get('/:id', requirePermission('PRODUCTION_ROUTE_CARD_VIEW'), productionController.findRouteCardById)
router.put('/:id', requirePermission('PRODUCTION_ROUTE_CARD_EDIT'), validateZod(UpdateSaveRouteCardInput), productionController.updateRouteCard)
router.delete('/:id', requirePermission('PRODUCTION_ROUTE_CARD_DELETE'), productionController.deleteRouteCard)

router.get('/:routeCardId/lines', requirePermission('PRODUCTION_ROUTE_CARD_LINE_VIEW'), productionController.findAllRouteCardLines)
router.post('/:routeCardId/lines', requirePermission('PRODUCTION_ROUTE_CARD_LINE_CREATE'), validateZod(CreateRouteCardLineInput), productionController.createRouteCardLine)
router.get('/:routeCardId/lines/:id', requirePermission('PRODUCTION_ROUTE_CARD_LINE_VIEW'), productionController.findRouteCardLineById)
router.put('/:routeCardId/lines/:id', requirePermission('PRODUCTION_ROUTE_CARD_LINE_EDIT'), validateZod(UpdateRouteCardLineInput), productionController.updateRouteCardLine)
router.delete('/:routeCardId/lines/:id', requirePermission('PRODUCTION_ROUTE_CARD_LINE_DELETE'), productionController.deleteRouteCardLine)

module.exports = router
