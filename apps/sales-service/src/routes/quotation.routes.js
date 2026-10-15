const { Router } = require('express')
const { salesController } = require('../controllers')
const { authenticate, requirePermission, validateZod } = require('../middleware')
const { SaveQuotationInput, UpdateSaveQuotationInput } = require('../schemas')
const { cacheMiddleware, invalidateCache } = require('@aerospace/shared-utils')

const router = Router()
router.use(authenticate)

router.get('/', requirePermission('SALES_QUOTATION_VIEW'), cacheMiddleware('sales:quotations', 60), salesController.findAllQuotations)
router.post('/', requirePermission('SALES_QUOTATION_CREATE'), validateZod(SaveQuotationInput), invalidateCache('sales:quotations'), salesController.createQuotation)
router.get('/options', salesController.getQuotationOptions)
router.get('/:id', requirePermission('SALES_QUOTATION_VIEW'), cacheMiddleware('sales:quotations', 120), salesController.findQuotationById)
router.put('/:id', requirePermission('SALES_QUOTATION_EDIT'), validateZod(UpdateSaveQuotationInput), invalidateCache('sales:quotations'), salesController.updateQuotation)
router.delete('/:id', requirePermission('SALES_QUOTATION_DELETE'), invalidateCache('sales:quotations'), salesController.deleteQuotation)

module.exports = router
