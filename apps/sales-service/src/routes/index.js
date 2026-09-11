const { Router } = require('express')
const { authenticate, requirePermission } = require('../middleware')
const healthRoutes = require('./health.routes')
const customerRoutes = require('./customer.routes')
const quotationRoutes = require('./quotation.routes')
const customerOrderRoutes = require('./customer-order.routes')
const workOrderRoutes = require('./work-order.routes')
const saleInvoiceRoutes = require('./sale-invoice.routes')
const { salesController } = require('../controllers')
const { Quotation, QuotationLine, CustomerOrder, CustomerOrderLine, WorkOrder, SaleInvoice } = require('../models')

const router = Router()
router.use('/health', healthRoutes)
router.use('/customers', customerRoutes)
router.use('/quotations', quotationRoutes)
router.use('/customer-orders', customerOrderRoutes)
router.use('/work-orders', workOrderRoutes)
router.use('/sale-invoices', saleInvoiceRoutes)
router.get('/stats', authenticate, requirePermission('ALL_ACCESS'), salesController.getStats)

const depMap = {
  quotation: [
    { model: 'QuotationLine', desc: 'Quotation Lines', check: async (id) => QuotationLine.count({ where: { quotationId: id }, paranoid: false }) },
  ],
  customerorder: [
    { model: 'CustomerOrderLine', desc: 'Order Lines', check: async (id) => CustomerOrderLine.count({ where: { customerOrderId: id }, paranoid: false }) },
    { model: 'WorkOrder', desc: 'Work Orders', check: async (id) => WorkOrder.count({ where: { customerOrderId: id }, paranoid: false }) },
  ],
}

router.get('/check-dependencies/:model/:id', authenticate, async (req, res) => {
  try {
    const { model, id } = req.params
    const checks = depMap[model.toLowerCase()]
    if (!checks) return res.json({ success: true, data: { dependencies: [] } })
    const results = await Promise.all(checks.map(async (d) => ({ model: d.model, description: d.desc, count: await d.check(id) })))
    res.json({ success: true, data: { dependencies: results } })
  } catch (err) {
    res.status(500).json({ success: false, message: err.message })
  }
})

module.exports = router
