const { Router } = require('express')
const { authenticate, requirePermission } = require('../middleware')
const { materialController } = require('../controllers')
const healthRoutes = require('./health.routes')
const orderRegisterRoutes = require('./order-register.routes')
const purchaseOrderRoutes = require('./purchase-order.routes')
const vendorRoutes = require('./vendor.routes')
const materialInwardRoutes = require('./material-inward.routes')
const quarantineReviewRoutes = require('./quarantine-review.routes')
const batchManagementRoutes = require('./batch-management.routes')
const batchTraceabilityRoutes = require('./batch-traceability.routes')
const deliveryChallanRoutes = require('./delivery-challan.routes')
const inventoryAllocationRoutes = require('./inventory-allocation.routes')
const dispatchDetailsRoutes = require('./dispatch-details.routes')
const closedChallanDetailsRoutes = require('./closed-challan-details.routes')
const processInventoryRoutes = require('./process-inventory.routes')
const customerRoutes = require('./customer.routes')
const poTermsRoutes = require('./po-terms.routes')
const stockRegisterRoutes = require('./stock-register.routes')
const locationRoutes = require('./location.routes')
const materialIssueRoutes = require('./material-issue.routes')
const materialReturnRoutes = require('./material-return.routes')
const materialReturnedNoteRoutes = require('./material-returned-note.routes')
const materialRequirementRoutes = require('./material-requirement.routes')
const rejectionReturnRoutes = require('./rejection-return.routes')
const purchaseInwardRoutes = require('./purchase-inward.routes')
const stockShortageRoutes = require('./stock-shortage.routes')
const vendorStockRoutes = require('./vendor-stock.routes')
const outsourcingOrderRoutes = require('./outsourcing-order.routes')
const outsourcingInwardRoutes = require('./outsourcing-inward.routes')
const { Customer, Supplier, PurchaseOrder, PurchaseOrderLine, PurchaseOrderTermSelection, MaterialInward, MaterialInwardLine, DeliveryChallan, DeliveryChallanLine, Batch, BatchEvent, PurchaseInward, PurchaseInwardLine, MaterialIssue, MaterialReturn, MaterialReturnedNote, MaterialRequirement, RejectionReturn, OrderRegister, OutsourcingOrder, OutsourcingOrderLine, OutsourcingOrderTermSelection, OutsourcingInward, OutsourcingInwardLine } = require('../models')
const { Op } = require('sequelize')

const router = Router()
router.use('/health', healthRoutes)
router.use('/order-register', orderRegisterRoutes)
router.use('/purchase-orders', purchaseOrderRoutes)
router.use('/vendors', vendorRoutes)
router.use('/material-inward', materialInwardRoutes)
router.use('/quarantine-review', quarantineReviewRoutes)
router.use('/batch-management', batchManagementRoutes)
router.use('/batch-traceability', batchTraceabilityRoutes)
router.use('/delivery-challans', deliveryChallanRoutes)
router.use('/inventory-allocation', inventoryAllocationRoutes)
router.use('/dispatch-details', dispatchDetailsRoutes)
router.use('/closed-challan-details', closedChallanDetailsRoutes)
router.use('/process-inventory', processInventoryRoutes)
router.use('/customers', customerRoutes)
router.use('/po-terms', poTermsRoutes)
router.use('/stock-register', stockRegisterRoutes)
router.use('/locations', locationRoutes)
router.use('/material-issues', materialIssueRoutes)
router.use('/material-returns', materialReturnRoutes)
router.use('/material-returned-notes', materialReturnedNoteRoutes)
router.use('/material-requirements', materialRequirementRoutes)
router.use('/rejection-returns', rejectionReturnRoutes)
router.use('/purchase-inward', purchaseInwardRoutes)
router.use('/stock-shortages', stockShortageRoutes)
router.use('/vendor-stock', vendorStockRoutes)
router.use('/outsourcing-orders', outsourcingOrderRoutes)
router.use('/outsourcing-inwards', outsourcingInwardRoutes)
router.get('/stats', authenticate, requirePermission('MATERIAL_PO_MANAGE'), materialController.getStats)

const depMap = {
  customer: [
    { model: 'OrderRegister', desc: 'Order Registers', check: async (id) => OrderRegister.count({ where: { customerId: id }, paranoid: false }) },
    { model: 'MaterialInward', desc: 'Material Inwards', check: async (id) => MaterialInward.count({ where: { customerId: id }, paranoid: false }) },
    { model: 'DeliveryChallan', desc: 'Delivery Challans', check: async (id) => DeliveryChallan.count({ where: { customerId: id }, paranoid: false }) },
  ],
  supplier: [
    { model: 'PurchaseOrder', desc: 'Purchase Orders', check: async (id) => PurchaseOrder.count({ where: { supplierId: id }, paranoid: false }) },
    { model: 'OutsourcingOrder', desc: 'Outsourcing Orders', check: async (id) => OutsourcingOrder.count({ where: { supplierId: id }, paranoid: false }) },
    { model: 'DeliveryChallan', desc: 'Delivery Challans', check: async (id) => DeliveryChallan.count({ where: { supplierId: id }, paranoid: false }) },
  ],
  purchaseorder: [
    { model: 'PurchaseOrderLine', desc: 'PO Line Items', check: async (id) => PurchaseOrderLine.count({ where: { purchaseOrderId: id }, paranoid: false }) },
    { model: 'PurchaseOrderTermSelection', desc: 'PO Term Selections', check: async (id) => PurchaseOrderTermSelection.count({ where: { purchaseOrderId: id }, paranoid: false }) },
    { model: 'PurchaseInward', desc: 'Purchase Inwards', check: async (id) => PurchaseInward.count({ where: { purchaseOrderId: id }, paranoid: false }) },
  ],
  outsourcingorder: [
    { model: 'OutsourcingOrderLine', desc: 'Outsourcing Order Lines', check: async (id) => OutsourcingOrderLine.count({ where: { outsourcingOrderId: id }, paranoid: false }) },
    { model: 'OutsourcingOrderTermSelection', desc: 'Outsourcing Term Selections', check: async (id) => OutsourcingOrderTermSelection.count({ where: { outsourcingOrderId: id }, paranoid: false }) },
    { model: 'OutsourcingInward', desc: 'Outsourcing Inwards', check: async (id) => OutsourcingInward.count({ where: { outsourcingOrderId: id }, paranoid: false }) },
  ],
  outsourcinginward: [
    { model: 'OutsourcingInwardLine', desc: 'Outsourcing Inward Lines', check: async (id) => OutsourcingInwardLine.count({ where: { outsourcingInwardId: id }, paranoid: false }) },
  ],
  materialinward: [
    { model: 'MaterialInwardLine', desc: 'Inward Lines', check: async (id) => MaterialInwardLine.count({ where: { materialInwardId: id }, paranoid: false }) },
  ],
  batch: [
    { model: 'BatchEvent', desc: 'Batch Events', check: async (id) => BatchEvent.count({ where: { batchId: id }, paranoid: false }) },
    { model: 'Batch (children)', desc: 'Child Batches', check: async (id) => Batch.count({ where: { parentBatchId: id }, paranoid: false }) },
  ],
  deliverychallan: [
    { model: 'DeliveryChallanLine', desc: 'Challan Lines', check: async (id) => DeliveryChallanLine.count({ where: { deliveryChallanId: id }, paranoid: false }) },
  ],
  purchaseinward: [
    { model: 'PurchaseInwardLine', desc: 'Inward Lines', check: async (id) => PurchaseInwardLine.count({ where: { purchaseInwardId: id }, paranoid: false }) },
  ],
  materialrequirement: [
    { model: 'MaterialIssue', desc: 'Material Issues', check: async (id) => MaterialIssue.count({ where: { mrRequirementId: id }, paranoid: false }) },
    { model: 'MaterialReturnedNote', desc: 'Material Returned Notes', check: async (id) => MaterialReturnedNote.count({ where: { mrRequirementId: id }, paranoid: false }) },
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
