const { Router } = require('express')
const { productionController } = require('../controllers')
const { authenticate, requirePermission, validateZod } = require('../middleware')
const { SaveRouteCardInput, UpdateSaveRouteCardInput, CreateRouteCardLineInput, UpdateRouteCardLineInput } = require('../schemas')
const { cacheMiddleware, invalidateCache } = require('@aerospace/shared-utils')

const router = Router()
router.use(authenticate)

router.get('/', requirePermission('PRODUCTION_ROUTE_CARD_VIEW'), cacheMiddleware('production:route-cards', 60), productionController.findAllRouteCards)
router.post('/', requirePermission('PRODUCTION_ROUTE_CARD_CREATE'), validateZod(SaveRouteCardInput), invalidateCache('production:route-cards'), productionController.createRouteCard)
router.get('/options', productionController.getRouteCardOptions)
router.get('/:id', requirePermission('PRODUCTION_ROUTE_CARD_VIEW'), cacheMiddleware('production:route-cards', 120), productionController.findRouteCardById)
router.put('/:id', requirePermission('PRODUCTION_ROUTE_CARD_EDIT'), validateZod(UpdateSaveRouteCardInput), invalidateCache('production:route-cards'), productionController.updateRouteCard)
router.delete('/:id', requirePermission('PRODUCTION_ROUTE_CARD_DELETE'), invalidateCache('production:route-cards'), productionController.deleteRouteCard)

router.get('/:routeCardId/lines', requirePermission(['PRODUCTION_ROUTE_CARD_LINE_VIEW', 'PRODUCTION_ROUTE_CARD_VIEW']), cacheMiddleware('production:route-card-lines', 60), productionController.findAllRouteCardLines)
router.post('/:routeCardId/lines', requirePermission(['PRODUCTION_ROUTE_CARD_LINE_CREATE', 'PRODUCTION_ROUTE_CARD_CREATE']), validateZod(CreateRouteCardLineInput), invalidateCache('production:route-card-lines'), productionController.createRouteCardLine)
router.get('/:routeCardId/lines/:id', requirePermission(['PRODUCTION_ROUTE_CARD_LINE_VIEW', 'PRODUCTION_ROUTE_CARD_VIEW']), cacheMiddleware('production:route-card-lines', 120), productionController.findRouteCardLineById)
router.put('/:routeCardId/lines/:id', requirePermission(['PRODUCTION_ROUTE_CARD_LINE_EDIT', 'PRODUCTION_ROUTE_CARD_EDIT']), validateZod(UpdateRouteCardLineInput), invalidateCache('production:route-card-lines'), productionController.updateRouteCardLine)
router.delete('/:routeCardId/lines/:id', requirePermission(['PRODUCTION_ROUTE_CARD_LINE_DELETE', 'PRODUCTION_ROUTE_CARD_DELETE']), invalidateCache('production:route-card-lines'), productionController.deleteRouteCardLine)

module.exports = router
