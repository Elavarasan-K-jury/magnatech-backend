const { Router } = require('express')
const { salesController } = require('../controllers')
const { authenticate, requirePermission, validateZod } = require('../middleware')
const { CreateSaleInvoiceInput, UpdateSaleInvoiceInput } = require('../schemas')
const { cacheMiddleware, invalidateCache } = require('@aerospace/shared-utils')

const router = Router()
router.use(authenticate)

router.get('/', requirePermission('SALES_SALE_INVOICE_VIEW'), cacheMiddleware('sales:sale-invoices', 60), salesController.findAllSaleInvoices)
router.post('/', requirePermission('SALES_SALE_INVOICE_CREATE'), validateZod(CreateSaleInvoiceInput), invalidateCache('sales:sale-invoices'), salesController.createSaleInvoice)
router.get('/options', salesController.getSaleInvoiceOptions)
router.get('/:id', requirePermission('SALES_SALE_INVOICE_VIEW'), cacheMiddleware('sales:sale-invoices', 120), salesController.findSaleInvoiceById)
router.put('/:id', requirePermission('SALES_SALE_INVOICE_EDIT'), validateZod(UpdateSaleInvoiceInput), invalidateCache('sales:sale-invoices'), salesController.updateSaleInvoice)
router.delete('/:id', requirePermission('SALES_SALE_INVOICE_DELETE'), invalidateCache('sales:sale-invoices'), salesController.deleteSaleInvoice)

module.exports = router
