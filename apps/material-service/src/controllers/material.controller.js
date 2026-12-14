const { materialService } = require('../services')
const { shortageService } = require('../services/shortage.service')
const { purchaseHistoryService } = require('../services/purchase-history.service')
const { sendSuccess, sendPaginated } = require('@aerospace/shared-utils')
const {
  Supplier, PurchaseOrder, PurchaseOrderLine, PurchaseOrderTerm,
  StockRegister, Location, MaterialRequirement, PurchaseInward, PurchaseInwardLine, Batch,
} = require('../models')

async function notifyShortageEval(input) {
  try { await shortageService.evaluateRequirements(input) } catch (e) { console.error('[shortage] evaluate:', e.message) }
}

function meta(req) {
  return { ip: req.ip, userAgent: req.headers['user-agent'], userId: req.user?.id }
}

class MaterialController {
  async getStats(req, res, next) {
    try { const result = await materialService.getStats(req.query); sendSuccess(res, result, 'Stats fetched') }
    catch (e) { next(e) }
  }
  async findAllOrders(req, res, next) {
    try { const result = await materialService.findAllOrders(req.query); sendSuccess(res, result.data, 'Orders fetched') }
    catch (e) { next(e) }
  }
  async createOrder(req, res, next) {
    try { const result = await materialService.createOrder(req.body, meta(req)); sendSuccess(res, result, 'Order created', 201) }
    catch (e) { next(e) }
  }
  async findOrderById(req, res, next) {
    try { const result = await materialService.findOrderById(req.params.id); sendSuccess(res, result, 'Order fetched') }
    catch (e) { next(e) }
  }
  async updateOrder(req, res, next) {
    try { const result = await materialService.updateOrder(req.params.id, req.body, meta(req)); sendSuccess(res, result, 'Order updated') }
    catch (e) { next(e) }
  }
  async cancelOrder(req, res, next) {
    try { const result = await materialService.cancelOrder(req.params.id, meta(req)); sendSuccess(res, result, 'Order cancelled') }
    catch (e) { next(e) }
  }
  async closeOrder(req, res, next) {
    try { const result = await materialService.closeOrder(req.params.id, meta(req)); sendSuccess(res, result, 'Order closed') }
    catch (e) { next(e) }
  }
  async deleteOrder(req, res, next) {
    try { await materialService.deleteOrder(req.params.id, meta(req)); sendSuccess(res, null, 'Order deleted') }
    catch (e) { next(e) }
  }

  async findAllCustomers(req, res, next) {
    try { const result = await materialService.findAllCustomers(req.query); sendSuccess(res, result.data, 'Customers fetched') }
    catch (e) { next(e) }
  }
  async findCustomerById(req, res, next) {
    try { const result = await materialService.findCustomerById(req.params.id); sendSuccess(res, result, 'Customer fetched') }
    catch (e) { next(e) }
  }

  async findAllPurchaseOrders(req, res, next) {
    try { const result = await materialService.findAllPurchaseOrders(req.query); sendSuccess(res, result.data, 'Purchase orders fetched') }
    catch (e) { next(e) }
  }
  async createPurchaseOrder(req, res, next) {
    try { const result = await materialService.createPurchaseOrder(req.body, meta(req)); sendSuccess(res, result, 'Purchase order created', 201) }
    catch (e) { next(e) }
  }
  async findPurchaseOrderById(req, res, next) {
    try { const result = await materialService.findPurchaseOrderById(req.params.id); sendSuccess(res, result, 'Purchase order fetched') }
    catch (e) { next(e) }
  }
  async createPurchaseOrderPayment(req, res, next) {
    try { const result = await materialService.createPurchaseOrderPayment(req.params.id, req.body, meta(req)); sendSuccess(res, result, 'Purchase order payment recorded', 201) }
    catch (e) { next(e) }
  }
  async findPurchaseOrderPayments(req, res, next) {
    try { const result = await materialService.findPurchaseOrderPayments(req.params.id); sendSuccess(res, result, 'Purchase order payments fetched') }
    catch (e) { next(e) }
  }
  async getLastPurchases(req, res, next) {
    try {
      const raw = req.query.partNumbers ?? req.query.partNumber ?? ''
      const partNumbers = Array.isArray(raw) ? raw : String(raw).split(',')
      const result = await purchaseHistoryService.findLastPurchases(partNumbers, { excludePoId: req.query.excludePoId || null })
      sendSuccess(res, result, 'Last purchases fetched')
    } catch (e) { next(e) }
  }
  async updatePurchaseOrder(req, res, next) {
    try { const result = await materialService.updatePurchaseOrder(req.params.id, req.body, meta(req)); sendSuccess(res, result, 'Purchase order updated') }
    catch (e) { next(e) }
  }
  async approvePurchaseOrder(req, res, next) {
    try { const result = await materialService.approvePurchaseOrder(req.params.id, meta(req)); sendSuccess(res, result, 'Purchase order approved') }
    catch (e) { next(e) }
  }
  async amendPurchaseOrder(req, res, next) {
    try { const result = await materialService.amendPurchaseOrder(req.params.id, req.body, meta(req)); sendSuccess(res, result, 'Purchase order amended') }
    catch (e) { next(e) }
  }
  async trackPurchaseOrder(req, res, next) {
    try { const result = await materialService.trackPurchaseOrder(req.params.id); sendSuccess(res, result, 'Purchase order status fetched') }
    catch (e) { next(e) }
  }
  async deletePurchaseOrder(req, res, next) {
    try { await materialService.deletePurchaseOrder(req.params.id, meta(req)); sendSuccess(res, null, 'Purchase order deleted') }
    catch (e) { next(e) }
  }

  async findAllPurchaseInwards(req, res, next) {
    try { const result = await materialService.findAllPurchaseInwards(req.query); sendSuccess(res, result.data, 'Purchase inwards fetched') }
    catch (e) { next(e) }
  }
  async createPurchaseInward(req, res, next) {
    try { const result = await materialService.createPurchaseInward(req.body, meta(req)); sendSuccess(res, result, 'Purchase inward created', 201) }
    catch (e) { next(e) }
  }
  async findPurchaseInwardById(req, res, next) {
    try { const result = await materialService.findPurchaseInwardById(req.params.id); sendSuccess(res, result, 'Purchase inward fetched') }
    catch (e) { next(e) }
  }
  async updatePurchaseInward(req, res, next) {
    try { const result = await materialService.updatePurchaseInward(req.params.id, req.body, meta(req)); sendSuccess(res, result, 'Purchase inward updated') }
    catch (e) { next(e) }
  }
  async inspectPurchaseInward(req, res, next) {
    try { const result = await materialService.inspectPurchaseInward(req.params.id, req.body, meta(req)); sendSuccess(res, result, 'Inspection recorded') }
    catch (e) { next(e) }
  }
  async returnPurchaseInward(req, res, next) {
    try { const result = await materialService.returnPurchaseInward(req.params.id, req.body, meta(req)); sendSuccess(res, result, 'Rejection return recorded') }
    catch (e) { next(e) }
  }
  async deletePurchaseInward(req, res, next) {
    try { await materialService.deletePurchaseInward(req.params.id, meta(req)); sendSuccess(res, null, 'Purchase inward deleted') }
    catch (e) { next(e) }
  }

  async findAllVendors(req, res, next) {
    try { const result = await materialService.findAllVendors(req.query); sendSuccess(res, result.data, 'Vendors fetched') }
    catch (e) { next(e) }
  }
  async createVendor(req, res, next) {
    try { const result = await materialService.createVendor(req.body, meta(req)); sendSuccess(res, result, 'Vendor created', 201) }
    catch (e) { next(e) }
  }
  async findVendorById(req, res, next) {
    try { const result = await materialService.findVendorById(req.params.id); sendSuccess(res, result, 'Vendor fetched') }
    catch (e) { next(e) }
  }
  async updateVendor(req, res, next) {
    try { const result = await materialService.updateVendor(req.params.id, req.body, meta(req)); sendSuccess(res, result, 'Vendor updated') }
    catch (e) { next(e) }
  }
  async deleteVendor(req, res, next) {
    try { await materialService.deleteVendor(req.params.id, meta(req)); sendSuccess(res, null, 'Vendor deleted') }
    catch (e) { next(e) }
  }

  async findAllMaterialInward(req, res, next) {
    try { const result = await materialService.findAllMaterialInward(req.query); sendSuccess(res, result.data, 'Material inward records fetched') }
    catch (e) { next(e) }
  }
  async createMaterialInward(req, res, next) {
    try { const result = await materialService.createMaterialInward(req.body, meta(req)); sendSuccess(res, result, 'Material inward created', 201) }
    catch (e) { next(e) }
  }
  async findMaterialInwardById(req, res, next) {
    try { const result = await materialService.findMaterialInwardById(req.params.id); sendSuccess(res, result, 'Material inward fetched') }
    catch (e) { next(e) }
  }
  async updateMaterialInward(req, res, next) {
    try { const result = await materialService.updateMaterialInward(req.params.id, req.body, meta(req)); sendSuccess(res, result, 'Material inward updated') }
    catch (e) { next(e) }
  }
  async closeMaterialInward(req, res, next) {
    try { const result = await materialService.closeMaterialInward(req.params.id, meta(req)); sendSuccess(res, result, 'Material inward closed') }
    catch (e) { next(e) }
  }
  async deleteMaterialInward(req, res, next) {
    try { await materialService.deleteMaterialInward(req.params.id, meta(req)); sendSuccess(res, null, 'Material inward deleted') }
    catch (e) { next(e) }
  }

  async findAllQuarantineReviews(req, res, next) {
    try { const result = await materialService.findAllQuarantineReviews(req.query); sendSuccess(res, result.data, 'Quarantine reviews fetched') }
    catch (e) { next(e) }
  }
  async findQuarantineReviewById(req, res, next) {
    try { const result = await materialService.findQuarantineReviewById(req.params.id); sendSuccess(res, result, 'Quarantine review fetched') }
    catch (e) { next(e) }
  }
  async releaseQuarantine(req, res, next) {
    try { const result = await materialService.releaseQuarantine(req.params.id, meta(req)); sendSuccess(res, result, 'Quarantine released') }
    catch (e) { next(e) }
  }
  async rejectQuarantine(req, res, next) {
    try { const result = await materialService.rejectQuarantine(req.params.id, meta(req)); sendSuccess(res, result, 'Quarantine rejected') }
    catch (e) { next(e) }
  }

  async findAllBatches(req, res, next) {
    try { const result = await materialService.findAllBatches(req.query); sendSuccess(res, result.data, 'Batches fetched') }
    catch (e) { next(e) }
  }
  async createBatch(req, res, next) {
    try { const result = await materialService.createBatch(req.body, meta(req)); sendSuccess(res, result, 'Batch created', 201) }
    catch (e) { next(e) }
  }
  async findBatchById(req, res, next) {
    try { const result = await materialService.findBatchById(req.params.id); sendSuccess(res, result, 'Batch fetched') }
    catch (e) { next(e) }
  }
  async updateBatch(req, res, next) {
    try { const result = await materialService.updateBatch(req.params.id, req.body, meta(req)); sendSuccess(res, result, 'Batch updated') }
    catch (e) { next(e) }
  }
  async splitBatch(req, res, next) {
    try { const result = await materialService.splitBatch(req.params.id, req.body, meta(req)); sendSuccess(res, result, 'Batch split', 201) }
    catch (e) { next(e) }
  }
  async closeBatch(req, res, next) {
    try { const result = await materialService.closeBatch(req.params.id, meta(req)); sendSuccess(res, result, 'Batch closed') }
    catch (e) { next(e) }
  }
  async deleteBatch(req, res, next) {
    try { await materialService.deleteBatch(req.params.id, meta(req)); sendSuccess(res, null, 'Batch deleted') }
    catch (e) { next(e) }
  }

  async searchBatchTraceability(req, res, next) {
    try { const result = await materialService.searchBatchTraceability(req.query); sendSuccess(res, result.data, 'Traceability results fetched') }
    catch (e) { next(e) }
  }
  async findBatchTraceabilityById(req, res, next) {
    try { const result = await materialService.findBatchTraceabilityById(req.params.id); sendSuccess(res, result, 'Traceability details fetched') }
    catch (e) { next(e) }
  }

  async findAllDeliveryChallans(req, res, next) {
    try { const result = await materialService.findAllDeliveryChallans(req.query); sendSuccess(res, result.data, 'Delivery challans fetched') }
    catch (e) { next(e) }
  }
  async createDeliveryChallan(req, res, next) {
    try { const result = await materialService.createDeliveryChallan(req.body, meta(req)); sendSuccess(res, result, 'Delivery challan created', 201) }
    catch (e) { next(e) }
  }
  async findDeliveryChallanById(req, res, next) {
    try { const result = await materialService.findDeliveryChallanById(req.params.id); sendSuccess(res, result, 'Delivery challan fetched') }
    catch (e) { next(e) }
  }
  async updateDeliveryChallan(req, res, next) {
    try { const result = await materialService.updateDeliveryChallan(req.params.id, req.body, meta(req)); sendSuccess(res, result, 'Delivery challan updated') }
    catch (e) { next(e) }
  }
  async closeDeliveryChallan(req, res, next) {
    try { const result = await materialService.closeDeliveryChallan(req.params.id, meta(req)); sendSuccess(res, result, 'Delivery challan closed') }
    catch (e) { next(e) }
  }
  async matchDeliveryChallanToPO(req, res, next) {
    try { const result = await materialService.matchDeliveryChallanToPO(req.params.id, req.body, meta(req)); sendSuccess(res, result, 'Delivery challan matched to PO') }
    catch (e) { next(e) }
  }
  async deleteDeliveryChallan(req, res, next) {
    try { await materialService.deleteDeliveryChallan(req.params.id, meta(req)); sendSuccess(res, null, 'Delivery challan deleted') }
    catch (e) { next(e) }
  }

  async findAllInventoryAllocations(req, res, next) {
    try { const result = await materialService.findAllInventoryAllocations(req.query); sendSuccess(res, result.data, 'Inventory allocations fetched') }
    catch (e) { next(e) }
  }
  async createInventoryAllocation(req, res, next) {
    try { const result = await materialService.createInventoryAllocation(req.body, meta(req)); sendSuccess(res, result, 'Inventory allocation created', 201) }
    catch (e) { next(e) }
  }
  async findInventoryAllocationById(req, res, next) {
    try { const result = await materialService.findInventoryAllocationById(req.params.id); sendSuccess(res, result, 'Inventory allocation fetched') }
    catch (e) { next(e) }
  }
  async updateInventoryAllocation(req, res, next) {
    try { const result = await materialService.updateInventoryAllocation(req.params.id, req.body, meta(req)); sendSuccess(res, result, 'Inventory allocation updated') }
    catch (e) { next(e) }
  }
  async deleteInventoryAllocation(req, res, next) {
    try { await materialService.deleteInventoryAllocation(req.params.id, meta(req)); sendSuccess(res, null, 'Inventory allocation deleted') }
    catch (e) { next(e) }
  }

  async findDispatchDetails(req, res, next) {
    try { const result = await materialService.findDispatchDetails(req.query); sendSuccess(res, result.data, 'Dispatch details fetched') }
    catch (e) { next(e) }
  }
  async findClosedChallanDetails(req, res, next) {
    try { const result = await materialService.findClosedChallanDetails(req.query); sendSuccess(res, result.data, 'Closed challan details fetched') }
    catch (e) { next(e) }
  }
  async findProcessInventory(req, res, next) {
    try { const result = await materialService.findProcessInventory(req.query); sendSuccess(res, result.data, 'Process inventory fetched') }
    catch (e) { next(e) }
  }

  /* ─────────── STOCK REGISTER ─────────── */

  async findAllLocations(req, res, next) {
    try { const result = await materialService.findAllLocations(req.query); sendSuccess(res, result.data, 'Locations fetched') }
    catch (e) { next(e) }
  }
  async createLocation(req, res, next) {
    try { const result = await materialService.createLocation(req.body, meta(req)); sendSuccess(res, result, 'Location created', 201) }
    catch (e) { next(e) }
  }
  async findLocationById(req, res, next) {
    try { const result = await materialService.findLocationById(req.params.id); sendSuccess(res, result, 'Location fetched') }
    catch (e) { next(e) }
  }
  async updateLocation(req, res, next) {
    try { const result = await materialService.updateLocation(req.params.id, req.body, meta(req)); sendSuccess(res, result, 'Location updated') }
    catch (e) { next(e) }
  }
  async deleteLocation(req, res, next) {
    try { await materialService.deleteLocation(req.params.id, meta(req)); sendSuccess(res, null, 'Location deleted') }
    catch (e) { next(e) }
  }

  async findAllStockRegister(req, res, next) {
    try { const result = await materialService.findAllStockRegister(req.query); sendSuccess(res, result.data, 'Stock register entries fetched') }
    catch (e) { next(e) }
  }
  async createStockRegister(req, res, next) {
    try { const result = await materialService.createStockRegister(req.body, meta(req)); sendSuccess(res, result, 'Stock register entry created', 201) }
    catch (e) { next(e) }
  }
  async findStockRegisterById(req, res, next) {
    try { const result = await materialService.findStockRegisterById(req.params.id); sendSuccess(res, result, 'Stock register entry fetched') }
    catch (e) { next(e) }
  }
  async updateStockRegister(req, res, next) {
    try { const result = await materialService.updateStockRegister(req.params.id, req.body, meta(req)); sendSuccess(res, result, 'Stock register entry updated') }
    catch (e) { next(e) }
  }
  async deleteStockRegister(req, res, next) {
    try { await materialService.deleteStockRegister(req.params.id, meta(req)); sendSuccess(res, null, 'Stock register entry deleted') }
    catch (e) { next(e) }
  }

  /* ─────────── MATERIAL ISSUES ─────────── */

  async findAllMaterialIssues(req, res, next) {
    try { const result = await materialService.findAllMaterialIssues(req.query); sendSuccess(res, result.data, 'Material issues fetched') }
    catch (e) { next(e) }
  }
  async findVendorStock(req, res, next) {
    try {
      const result = await materialService.findVendorStock(req.query)
      sendPaginated(res, result.data, {
        total: result.total,
        page: result.page,
        limit: result.limit,
        summary: result.summary,
      }, 'Vendor stock fetched')
    } catch (e) { next(e) }
  }

  async findVendorStockVendors(_req, res, next) {
    try {
      const result = await materialService.findVendorStockVendors()
      sendSuccess(res, result, 'Vendor stock vendors fetched')
    } catch (e) { next(e) }
  }
  async createMaterialIssue(req, res, next) {
    try { const result = await materialService.createMaterialIssue(req.body, meta(req)); sendSuccess(res, result, 'Material issue created', 201) }
    catch (e) { next(e) }
  }
  async findRmPicklistIssueDetails(req, res, next) {
    try { const result = await materialService.findRmPicklistIssueDetails(req.params.orderId); sendSuccess(res, result, 'RM picklist issue details fetched') }
    catch (e) { next(e) }
  }
  async createRmPicklistIssue(req, res, next) {
    try { const result = await materialService.createRmPicklistIssue(req.body, meta(req)); sendSuccess(res, result, 'RM picklist material issue created', 201) }
    catch (e) { next(e) }
  }
  async findRmPicklistDeliveryChallan(req, res, next) {
    try { const result = await materialService.findRmPicklistDeliveryChallan(req.params.orderId, req.query.issueNo); sendSuccess(res, result, 'RM picklist delivery challan fetched') }
    catch (e) { next(e) }
  }
  async saveRmPicklistDeliveryChallan(req, res, next) {
    try { const result = await materialService.saveRmPicklistDeliveryChallan(req.params.orderId, req.body); sendSuccess(res, result, 'RM picklist delivery challan saved') }
    catch (e) { next(e) }
  }
  async exportRmPicklistDeliveryChallanExcel(req, res, next) {
    try { await materialService.exportRmPicklistDeliveryChallanExcel(req.body, res) }
    catch (e) { next(e) }
  }
  async findMaterialIssueById(req, res, next) {
    try { const result = await materialService.findMaterialIssueById(req.params.id); sendSuccess(res, result, 'Material issue fetched') }
    catch (e) { next(e) }
  }
  async updateMaterialIssue(req, res, next) {
    try { const result = await materialService.updateMaterialIssue(req.params.id, req.body, meta(req)); sendSuccess(res, result, 'Material issue updated') }
    catch (e) { next(e) }
  }
  async deleteMaterialIssue(req, res, next) {
    try { await materialService.deleteMaterialIssue(req.params.id, meta(req)); sendSuccess(res, null, 'Material issue deleted') }
    catch (e) { next(e) }
  }

  /* ─────────── MATERIAL RETURNS ─────────── */

  async findAllMaterialReturns(req, res, next) {
    try { const result = await materialService.findAllMaterialReturns(req.query); sendSuccess(res, result.data, 'Material returns fetched') }
    catch (e) { next(e) }
  }
  async createMaterialReturn(req, res, next) {
    try { const result = await materialService.createMaterialReturn(req.body, meta(req)); sendSuccess(res, result, 'Material return created', 201) }
    catch (e) { next(e) }
  }
  async submitMaterialReturn(req, res, next) {
    try { const result = await materialService.submitMaterialReturn(req.params.id); sendSuccess(res, result, 'Material return submitted to stock') }
    catch (e) { next(e) }
  }
  async findMaterialReturnById(req, res, next) {
    try { const result = await materialService.findMaterialReturnById(req.params.id); sendSuccess(res, result, 'Material return fetched') }
    catch (e) { next(e) }
  }
  async updateMaterialReturn(req, res, next) {
    try { const result = await materialService.updateMaterialReturn(req.params.id, req.body, meta(req)); sendSuccess(res, result, 'Material return updated') }
    catch (e) { next(e) }
  }
  async deleteMaterialReturn(req, res, next) {
    try { await materialService.deleteMaterialReturn(req.params.id, meta(req)); sendSuccess(res, null, 'Material return deleted') }
    catch (e) { next(e) }
  }

  /* ─────────── MATERIAL RETURNED NOTES ─────────── */

  async findAllMaterialReturnedNotes(req, res, next) {
    try { const result = await materialService.findAllMaterialReturnedNotes(req.query); sendSuccess(res, result.data, 'Material returned notes fetched') }
    catch (e) { next(e) }
  }
  async createMaterialReturnedNote(req, res, next) {
    try { const result = await materialService.createMaterialReturnedNote(req.body, meta(req)); sendSuccess(res, result, 'Material returned note created', 201) }
    catch (e) { next(e) }
  }
  async findMaterialReturnedNoteById(req, res, next) {
    try { const result = await materialService.findMaterialReturnedNoteById(req.params.id); sendSuccess(res, result, 'Material returned note fetched') }
    catch (e) { next(e) }
  }
  async updateMaterialReturnedNote(req, res, next) {
    try { const result = await materialService.updateMaterialReturnedNote(req.params.id, req.body, meta(req)); sendSuccess(res, result, 'Material returned note updated') }
    catch (e) { next(e) }
  }
  async deleteMaterialReturnedNote(req, res, next) {
    try { await materialService.deleteMaterialReturnedNote(req.params.id, meta(req)); sendSuccess(res, null, 'Material returned note deleted') }
    catch (e) { next(e) }
  }

  /* ─────────── MATERIAL REQUIREMENTS ─────────── */

  async getNextMrId(req, res, next) {
    try { const result = await materialService.nextMrId(); sendSuccess(res, { mrNumber: result }, 'Next MR ID fetched') }
    catch (e) { next(e) }
  }
  async findAllMaterialRequirements(req, res, next) {
    try { const result = await materialService.findAllMaterialRequirements(req.query); sendSuccess(res, result.data, 'Material requirements fetched') }
    catch (e) { next(e) }
  }
  async createMaterialRequirement(req, res, next) {
    try { const result = await materialService.createMaterialRequirement(req.body, meta(req)); await notifyShortageEval(result); sendSuccess(res, result, 'Material requirement created', 201) }
    catch (e) { next(e) }
  }
  async createMaterialRequirements(req, res, next) {
    try { const result = await materialService.createMaterialRequirements(req.body); await notifyShortageEval(result); sendSuccess(res, result, 'Material requirements created', 201) }
    catch (e) { next(e) }
  }
  async findMaterialRequirementById(req, res, next) {
    try { const result = await materialService.findMaterialRequirementById(req.params.id); sendSuccess(res, result, 'Material requirement fetched') }
    catch (e) { next(e) }
  }
  async updateMaterialRequirement(req, res, next) {
    try { const result = await materialService.updateMaterialRequirement(req.params.id, req.body, meta(req)); await notifyShortageEval(result); sendSuccess(res, result, 'Material requirement updated') }
    catch (e) { next(e) }
  }
  async deleteMaterialRequirement(req, res, next) {
    try {
      await materialService.deleteMaterialRequirement(req.params.id, meta(req))
      await shortageService.closeForRequirement(req.params.id).catch((e) => console.error('[shortage] closeForRequirement:', e.message))
      sendSuccess(res, null, 'Material requirement deleted')
    }
    catch (e) { next(e) }
  }

  async listStockShortages(req, res, next) {
    try {
      const result = await shortageService.listShortages({ includeClosed: req.query.includeClosed === '1' || req.query.includeClosed === 'true' })
      sendSuccess(res, result, 'Stock shortages fetched')
    }
    catch (e) { next(e) }
  }

  async listStockShortageGroups(req, res, next) {
    try {
      const result = await shortageService.listShortageGroups({ includeClosed: req.query.includeClosed === '1' || req.query.includeClosed === 'true' })
      sendSuccess(res, result, 'Stock shortage groups fetched')
    }
    catch (e) { next(e) }
  }

  /* ─────────── REJECTION RETURNS ─────────── */

  async findAllRejectionReturns(req, res, next) {
    try { const result = await materialService.findAllRejectionReturns(req.query); sendSuccess(res, result.data, 'Rejection returns fetched') }
    catch (e) { next(e) }
  }
  async createRejectionReturn(req, res, next) {
    try { const result = await materialService.createRejectionReturn(req.body, meta(req)); sendSuccess(res, result, 'Rejection return created', 201) }
    catch (e) { next(e) }
  }
  async findRejectionReturnById(req, res, next) {
    try { const result = await materialService.findRejectionReturnById(req.params.id); sendSuccess(res, result, 'Rejection return fetched') }
    catch (e) { next(e) }
  }
  async updateRejectionReturn(req, res, next) {
    try { const result = await materialService.updateRejectionReturn(req.params.id, req.body, meta(req)); sendSuccess(res, result, 'Rejection return updated') }
    catch (e) { next(e) }
  }
  async deleteRejectionReturn(req, res, next) {
    try { await materialService.deleteRejectionReturn(req.params.id, meta(req)); sendSuccess(res, null, 'Rejection return deleted') }
    catch (e) { next(e) }
  }

  async findAllPOTerms(req, res, next) {
    try { const result = await materialService.findAllPOTerms(); sendSuccess(res, result.data, 'PO terms fetched') }
    catch (e) { next(e) }
  }
  async createPOTerm(req, res, next) {
    try { const result = await materialService.createPOTerm(req.body, meta(req)); sendSuccess(res, result, 'PO term created', 201) }
    catch (e) { next(e) }
  }
  async updatePOTerm(req, res, next) {
    try { const result = await materialService.updatePOTerm(req.params.id, req.body, meta(req)); sendSuccess(res, result, 'PO term updated') }
    catch (e) { next(e) }
  }

  /* ─────────── PICKER OPTIONS (permission-free) ─────────── */

  async getVendorOptions(_req, res, next) {
    try { const rows = await Supplier.findAll({ attributes: ['id', 'name'], order: [['name', 'ASC']] }); sendSuccess(res, rows, 'Vendor options fetched') }
    catch (e) { next(e) }
  }

  async getPurchaseOrderOptions(_req, res, next) {
    try {
      const rows = await PurchaseOrder.findAll({
        attributes: ['id', 'poNumber', 'status', 'supplierId', 'supplierReference'],
        include: [
          { model: Supplier, as: 'supplier', attributes: ['id', 'name', 'code'] },
          { model: PurchaseOrderLine, as: 'lines', attributes: ['id', 'partNumber', 'description', 'quantity'] },
        ],
        order: [['createdAt', 'DESC']],
      })
      sendSuccess(res, rows, 'Purchase order options fetched')
    }
    catch (e) { next(e) }
  }

  async getPOTermOptions(_req, res, next) {
    try { const rows = await PurchaseOrderTerm.findAll({ attributes: ['id', 'text'], order: [['text', 'ASC']] }); sendSuccess(res, rows, 'PO term options fetched') }
    catch (e) { next(e) }
  }

  async getStockRegisterOptions(_req, res, next) {
    try { const rows = await StockRegister.findAll({ attributes: ['id', 'partNumber', 'locationBin', 'currentStock'], order: [['partNumber', 'ASC']] }); sendSuccess(res, rows, 'Stock register options fetched') }
    catch (e) { next(e) }
  }

  async getLocationOptions(_req, res, next) {
    try { const rows = await Location.findAll({ attributes: ['id', 'name', 'code'], order: [['name', 'ASC']] }); sendSuccess(res, rows, 'Location options fetched') }
    catch (e) { next(e) }
  }

  async getMaterialRequirementOptions(_req, res, next) {
    try {
      const rows = await MaterialRequirement.findAll({
        attributes: [
          'id', 'mrNumber', 'componentPartNo', 'componentPartName', 'quantityRequired',
          'quantityTotal', 'unit', 'productPartNo', 'productPartName', 'workOrderBatchNumber', 'batchNumber',
          'subAssemblyId', 'subAssemblyCode', 'subAssemblyName', 'subAssemblyBreakdown', 'createdAt',
        ],
        order: [['createdAt', 'DESC']],
      })
      sendSuccess(res, rows, 'Material requirement options fetched')
    }
    catch (e) { next(e) }
  }

  async getPurchaseInwardOptions(_req, res, next) {
    try {
      const rows = await PurchaseInward.findAll({
        attributes: ['id', 'orderNumber', 'status', 'supplierId', 'supplierName'],
        include: [
          { model: PurchaseInwardLine, as: 'lines', attributes: ['id', 'partNumber', 'quantityOrdered', 'quantityReceived', 'inspectionStatus', 'heatCode'] },
        ],
        order: [['createdAt', 'DESC']],
      })
      sendSuccess(res, rows, 'Purchase inward options fetched')
    }
    catch (e) { next(e) }
  }

  async getBatchOptions(_req, res, next) {
    try { const rows = await Batch.findAll({ attributes: ['id', 'batchNumber'], order: [['createdAt', 'DESC']] }); sendSuccess(res, rows, 'Batch options fetched') }
    catch (e) { next(e) }
  }
}

module.exports = { MaterialController, materialController: new MaterialController() }
