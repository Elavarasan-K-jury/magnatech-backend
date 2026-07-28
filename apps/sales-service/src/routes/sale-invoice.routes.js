const { Router } = require('express')
const { salesController } = require('../controllers')
const { authenticate, requirePermission, validateZod } = require('../middleware')
const { CreateSaleInvoiceInput, UpdateSaleInvoiceInput } = require('../schemas')

const router = Router()
router.use(authenticate)

router.get('/', requirePermission('SALES_SALE_INVOICE_VIEW'), salesController.findAllSaleInvoices)
router.post('/', requirePermission('SALES_SALE_INVOICE_CREATE'), validateZod(CreateSaleInvoiceInput), salesController.createSaleInvoice)
router.get('/:id', requirePermission('SALES_SALE_INVOICE_VIEW'), salesController.findSaleInvoiceById)
router.put('/:id', requirePermission('SALES_SALE_INVOICE_EDIT'), validateZod(UpdateSaleInvoiceInput), salesController.updateSaleInvoice)
router.delete('/:id', requirePermission('SALES_SALE_INVOICE_DELETE'), salesController.deleteSaleInvoice)

module.exports = router
