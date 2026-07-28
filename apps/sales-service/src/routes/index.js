const { Router } = require('express')
const healthRoutes = require('./health.routes')
const customerRoutes = require('./customer.routes')
const quotationRoutes = require('./quotation.routes')
const customerOrderRoutes = require('./customer-order.routes')
const workOrderRoutes = require('./work-order.routes')
const saleInvoiceRoutes = require('./sale-invoice.routes')

const router = Router()
router.use('/health', healthRoutes)
router.use('/customers', customerRoutes)
router.use('/quotations', quotationRoutes)
router.use('/customer-orders', customerOrderRoutes)
router.use('/work-orders', workOrderRoutes)
router.use('/sale-invoices', saleInvoiceRoutes)

module.exports = router
