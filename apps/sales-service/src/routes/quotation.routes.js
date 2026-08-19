const { Router } = require('express')
const { salesController } = require('../controllers')
const { authenticate, requirePermission, validateZod } = require('../middleware')
const { SaveQuotationInput, UpdateSaveQuotationInput } = require('../schemas')

const router = Router()
router.use(authenticate)

router.get('/', requirePermission('SALES_QUOTATION_VIEW'), salesController.findAllQuotations)
router.post('/', requirePermission('SALES_QUOTATION_CREATE'), validateZod(SaveQuotationInput), salesController.createQuotation)
router.get('/:id', requirePermission('SALES_QUOTATION_VIEW'), salesController.findQuotationById)
router.put('/:id', requirePermission('SALES_QUOTATION_EDIT'), validateZod(UpdateSaveQuotationInput), salesController.updateQuotation)
router.delete('/:id', requirePermission('SALES_QUOTATION_DELETE'), salesController.deleteQuotation)

module.exports = router
