const { z } = require('zod')
const { extendZodWithOpenApi } = require('@asteasolutions/zod-to-openapi')
const { registry } = require('./registry')

extendZodWithOpenApi(z)

const OrderRegisterCustomerRef = z.object({
  id: z.string().uuid(),
  name: z.string(),
}).passthrough().optional()

const CreateOrderRegisterInput = z.object({
  orderNumber: z.string().min(1).openapi({ example: 'ORD-2024-001' }),
  customerId: z.string().uuid().optional().openapi({ example: 'uuid' }),
  contractRef: z.string().optional().openapi({ example: 'CTR-001' }),
  description: z.string().optional(),
  quantity: z.number().positive(),
  unit: z.string().optional(),
  expectedDate: z.string().optional(),
  status: z.string().optional().default('pending'),
}).openapi('CreateOrderRegisterInput')

const UpdateOrderRegisterInput = CreateOrderRegisterInput.partial().openapi('UpdateOrderRegisterInput')

const MaterialInwardLineInput = z.object({
  partId: z.string().uuid().optional(),
  materialCode: z.string().optional(),
  quantity: z.number().positive(),
  storageRackNo: z.string().optional(),
  rmPricePerPiece: z.number().positive().optional(),
  heatCode: z.string().optional(),
})

const CreateMaterialInwardInput = z.object({
  challanNo: z.string().min(1).openapi({ example: 'MI-2024-001' }),
  challanDate: z.string().optional(),
  customerId: z.string().uuid().optional(),
  materialType: z.string().optional().openapi({ example: 'Customer Material' }),
  exciseChallanNo: z.string().optional(),
  exciseChallanDate: z.string().optional(),
  lines: z.array(MaterialInwardLineInput).min(1),
  notes: z.string().optional(),
}).openapi('CreateMaterialInwardInput')

const UpdateMaterialInwardInput = CreateMaterialInwardInput.partial().openapi('UpdateMaterialInwardInput')

const CreateBatchInput = z.object({
  batchNumber: z.string().min(1).openapi({ example: 'BATCH-2024-001' }),
  materialInwardLineId: z.string().uuid().optional(),
  description: z.string().optional(),
  remarks: z.string().optional(),
  quantity: z.number().positive(),
  unit: z.string().optional(),
  alloyType: z.string().optional(),
  heatNumber: z.string().optional(),
}).openapi('CreateBatchInput')

const UpdateBatchInput = CreateBatchInput.partial().openapi('UpdateBatchInput')

const SplitBatchInput = z.object({
  childBatchNumber: z.string().min(1),
  childQuantity: z.number().positive(),
  description: z.string().optional(),
  remarks: z.string().optional(),
}).openapi('SplitBatchInput')

const DCLineInput = z.object({
  sourceChallanLineId: z.string().uuid().optional(),
  description: z.string().optional(),
  quantity: z.number().positive(),
  remarks: z.string().optional(),
})

const CreateDeliveryChallanInput = z.object({
  dcNumber: z.string().min(1).openapi({ example: 'DC-2024-001' }),
  direction: z.enum(['to-customer', 'to-supplier']).openapi({ example: 'to-customer' }),
  customerId: z.string().uuid().optional(),
  supplierId: z.string().uuid().optional(),
  dcDate: z.string().optional(),
  dcType: z.string().optional(),
  modeOfDispatch: z.string().optional(),
  customerReference: z.string().optional(),
  referenceDate: z.string().optional(),
  generalComment: z.string().optional(),
  lines: z.array(DCLineInput).min(1),
}).openapi('CreateDeliveryChallanInput')

const UpdateDeliveryChallanInput = z.object({
  dcNumber: z.string().min(1).optional(),
  direction: z.enum(['to-customer', 'to-supplier']).optional(),
  customerId: z.string().uuid().optional(),
  supplierId: z.string().uuid().optional(),
  dcDate: z.string().optional(),
  dcType: z.string().optional(),
  modeOfDispatch: z.string().optional(),
  customerReference: z.string().optional(),
  referenceDate: z.string().optional(),
  generalComment: z.string().optional(),
  lines: z.array(DCLineInput).optional(),
}).openapi('UpdateDeliveryChallanInput')

const POItemInput = z.object({
  partNumber: z.string().min(1).openapi({ example: 'PRT-001' }),
  description: z.string().optional(),
  revision: z.string().optional(),
  quantity: z.number().positive(),
  requiredDate: z.string().optional(),
  note: z.string().optional(),
  unitPrice: z.number().positive().optional(),
  discount: z.number().min(0).optional().default(0),
})

const CreatePurchaseOrderInput = z.object({
  poNumber: z.string().min(1).openapi({ example: 'PO-2024-001' }),
  supplierId: z.string().uuid(),
  poDate: z.string().optional(),
  supplierReference: z.string().optional(),
  supplierReferenceDate: z.string().optional(),
  currency: z.string().optional().default('Rs'),
  notes: z.string().optional(),
  requiredDate: z.string().optional(),
  notLaterDate: z.string().optional(),
  items: z.array(POItemInput).min(1),
  termIds: z.array(z.string().uuid()).optional(),
}).openapi('CreatePurchaseOrderInput')

const UpdatePurchaseOrderInput = CreatePurchaseOrderInput.partial().openapi('UpdatePurchaseOrderInput')

const CreateVendorInput = z.object({
  name: z.string().min(1).openapi({ example: 'Acme Supply Co.' }),
  code: z.string().min(1).openapi({ example: 'VEN-001' }),
  contactPerson: z.string().optional(),
  email: z.string().email().optional(),
  phone: z.string().optional(),
  address: z.string().optional(),
  addressLine1: z.string().min(1).openapi({ example: '123 Industrial Area' }),
  addressLine2: z.string().min(1).openapi({ example: 'Phase 2' }),
  addressLine3: z.string().optional(),
  addressLine4: z.string().optional(),
  taxId: z.string().min(1).openapi({ example: '27AABCU9603R1ZN' }),
  gstDocUrl: z.string().optional().openapi({ example: 'https://.../gst-certificate.pdf' }),
  panDocUrl: z.string().optional().openapi({ example: 'https://.../pan-card.pdf' }),
  registrationFormUrl: z.string().optional().openapi({ example: 'https://.../vendor-registration-form.pdf' }),
  supplierScope: z.string().optional().openapi({ example: 'Raw Material' }),
  isActive: z.boolean().optional().default(true),
}).openapi('CreateVendorInput')

const UpdateVendorInput = CreateVendorInput.partial().openapi('UpdateVendorInput')

const CreateInventoryAllocationInput = z.object({
  batchId: z.string().uuid().openapi({ example: 'uuid' }),
  workOrderId: z.string().uuid().optional(),
  allocatedQuantity: z.number().positive(),
  allocatedTo: z.string().optional(),
  notes: z.string().optional(),
}).openapi('CreateInventoryAllocationInput')

const UpdateInventoryAllocationInput = CreateInventoryAllocationInput.partial().openapi('UpdateInventoryAllocationInput')

const CreatePOTermInput = z.object({
  text: z.string().min(1),
  isDefault: z.boolean().optional().default(false),
}).openapi('CreatePOTermInput')

const UpdatePOTermInput = z.object({
  text: z.string().min(1).optional(),
  isDefault: z.boolean().optional(),
  isActive: z.boolean().optional(),
}).openapi('UpdatePOTermInput')

const CreateCustomerInput = z.object({
  name: z.string().min(1),
  code: z.string().min(1),
  contactPerson: z.string().optional(),
  email: z.string().email().optional(),
  phone: z.string().optional(),
  address: z.string().optional(),
  taxId: z.string().optional(),
}).openapi('CreateCustomerInput')

const CreateStockRegisterInput = z.object({
  partNumber: z.string().min(1).openapi({ example: 'PN-001' }),
  description: z.string().optional(),
  unit: z.string().optional(),
  locationBin: z.string().optional(),
  currentStock: z.number().positive().optional().default(0),
  reorderLevel: z.number().positive().optional(),
}).openapi('CreateStockRegisterInput')

const UpdateStockRegisterInput = CreateStockRegisterInput.partial().openapi('UpdateStockRegisterInput')

const CreateLocationInput = z.object({
  name: z.string().min(1).openapi({ example: 'Aisle-01 Rack-A' }),
  code: z.string().optional(),
  description: z.string().optional(),
}).openapi('CreateLocationInput')

const UpdateLocationInput = CreateLocationInput.partial().openapi('UpdateLocationInput')

const CreateMaterialIssueInput = z.object({
  issueNo: z.string().min(1).openapi({ example: 'MI-2024-001' }),
  date: z.string().optional(),
  partNumber: z.string().min(1).openapi({ example: 'PN-001' }),
  description: z.string().optional(),
  quantityIssued: z.number().positive(),
  issuedTo: z.string().optional(),
  mrNumber: z.string().optional(),
  mrRequirementId: z.string().uuid().nullable().optional(),
  remarks: z.string().optional(),
}).openapi('CreateMaterialIssueInput')

const UpdateMaterialIssueInput = CreateMaterialIssueInput.partial().openapi('UpdateMaterialIssueInput')

const CreateMaterialReturnInput = z.object({
  returnNo: z.string().min(1).openapi({ example: 'MRN-2024-001' }),
  returnNoteNo: z.string().optional(),
  date: z.string().optional(),
  issueNo: z.string().optional(),
  msIssueId: z.string().uuid().nullable().optional(),
  mrNumber: z.string().optional(),
  partNumber: z.string().min(1).openapi({ example: 'PN-001' }),
  description: z.string().optional(),
  quantityIssued: z.number().optional(),
  quantityReturned: z.number().positive(),
  reason: z.string().optional(),
  remarks: z.string().optional(),
}).openapi('CreateMaterialReturnInput')

const UpdateMaterialReturnInput = CreateMaterialReturnInput.partial().openapi('UpdateMaterialReturnInput')

const CreateMaterialReturnedNoteInput = z.object({
  returnNoteNo: z.string().min(1).openapi({ example: 'MRN-2024-001' }),
  date: z.string().optional(),
  mrNumber: z.string().optional(),
  mrRequirementId: z.string().uuid().nullable().optional(),
  workOrderBatchNumber: z.string().optional(),
  productPartNo: z.string().optional(),
  componentPartNo: z.string().min(1).openapi({ example: 'COMP-001' }),
  componentPartName: z.string().optional(),
  unit: z.string().optional(),
  quantityRequired: z.number().optional(),
  quantityIssued: z.number().optional(),
  quantityReturned: z.number().positive(),
  reason: z.string().optional(),
  remarks: z.string().optional(),
}).openapi('CreateMaterialReturnedNoteInput')

const UpdateMaterialReturnedNoteInput = CreateMaterialReturnedNoteInput.partial().openapi('UpdateMaterialReturnedNoteInput')

const CreateMaterialRequirementInput = z.object({
  mrNumber: z.string().optional(),
  workOrderId: z.string().optional(),
  workOrderBatchNumber: z.string().optional(),
  workOrderDate: z.string().optional(),
  productPartNo: z.string().optional(),
  productPartName: z.string().optional(),
  componentPartNo: z.string().min(1).openapi({ example: 'COMP-001' }),
  componentPartName: z.string().optional(),
  unit: z.string().optional(),
  quantityRequired: z.number().positive().openapi({ example: 2 }),
  quantityTotal: z.number().positive().openapi({ example: 100 }),
  issuedQuantity: z.number().nonnegative().optional().default(0),
  status: z.string().optional().default('Open'),
}).openapi('CreateMaterialRequirementInput')

const UpdateMaterialRequirementInput = CreateMaterialRequirementInput.partial().openapi('UpdateMaterialRequirementInput')

const CreateRejectionReturnInput = z.object({
  rejectionNo: z.string().min(1).openapi({ example: 'RR-2024-001' }),
  date: z.string().optional(),
  supplierName: z.string().min(1),
  partNumber: z.string().min(1).openapi({ example: 'PN-001' }),
  quantityRejected: z.number().positive(),
  reason: z.string().optional(),
  returnStatus: z.string().optional().default('pending'),
}).openapi('CreateRejectionReturnInput')

const UpdateRejectionReturnInput = CreateRejectionReturnInput.partial().openapi('UpdateRejectionReturnInput')

const ReturnLineInput = z.object({
  purchaseInwardLineId: z.string().uuid(),
  denote: z.string().min(1).openapi({ example: 'RD-001' }),
  quantityReturned: z.number().positive(),
  reason: z.string().max(500).nullable().optional(),
})

const ReturnPurchaseInwardInput = z.object({
  returnedBy: z.string().min(1),
  lines: z.array(ReturnLineInput).min(1),
}).openapi('ReturnPurchaseInwardInput')

const PurchaseInwardLineInput = z.object({
  purchaseOrderLineId: z.string().uuid().nullable().optional(),
  partNumber: z.string().nullable().optional(),
  description: z.string().nullable().optional(),
  revision: z.string().nullable().optional(),
  quantityOrdered: z.number().nonnegative().nullable().optional(),
  quantityReceived: z.number().positive(),
  requiredDate: z.string().nullable().optional(),
})

const CreatePurchaseInwardInput = z.object({
  purchaseOrderId: z.string().uuid(),
  supplierId: z.string().uuid().nullable().optional(),
  supplierName: z.string().min(1),
  orderNumber: z.string().min(1).openapi({ example: 'PO-2024-001' }),
  dcReference: z.string().nullable().optional().openapi({ example: 'DC-001' }),
  dcDate: z.string().nullable().optional(),
  status: z.string().nullable().optional().default('open'),
  notes: z.string().nullable().optional(),
  lines: z.array(PurchaseInwardLineInput).min(1),
}).openapi('CreatePurchaseInwardInput')

const UpdatePurchaseInwardInput = CreatePurchaseInwardInput.partial().openapi('UpdatePurchaseInwardInput')

const InspectionLineInput = z.object({
  purchaseInwardLineId: z.string().uuid(),
  quantityAccepted: z.number().nonnegative(),
  quantityRejected: z.number().nonnegative(),
  rejectionReason: z.string().max(500).nullable().optional(),
})

const InspectPurchaseInwardInput = z.object({
  inspectedBy: z.string().min(1),
  lines: z.array(InspectionLineInput).min(1),
}).openapi('InspectPurchaseInwardInput')

registry.register('CreateOrderRegisterInput', CreateOrderRegisterInput)
registry.register('CreateMaterialInwardInput', CreateMaterialInwardInput)
registry.register('CreateBatchInput', CreateBatchInput)
registry.register('SplitBatchInput', SplitBatchInput)
registry.register('CreateDeliveryChallanInput', CreateDeliveryChallanInput)
registry.register('CreatePurchaseOrderInput', CreatePurchaseOrderInput)
registry.register('CreateVendorInput', CreateVendorInput)
registry.register('CreateInventoryAllocationInput', CreateInventoryAllocationInput)
registry.register('CreatePOTermInput', CreatePOTermInput)
registry.register('CreateCustomerInput', CreateCustomerInput)
registry.register('CreateStockRegisterInput', CreateStockRegisterInput)
registry.register('CreateMaterialIssueInput', CreateMaterialIssueInput)
registry.register('CreateMaterialReturnInput', CreateMaterialReturnInput)
registry.register('CreateMaterialReturnedNoteInput', CreateMaterialReturnedNoteInput)
registry.register('CreateMaterialRequirementInput', CreateMaterialRequirementInput)
registry.register('CreateRejectionReturnInput', CreateRejectionReturnInput)
registry.register('CreatePurchaseInwardInput', CreatePurchaseInwardInput)
registry.register('CreateLocationInput', CreateLocationInput)

module.exports = {
  CreateOrderRegisterInput, UpdateOrderRegisterInput,
  CreatePurchaseOrderInput, UpdatePurchaseOrderInput,
  CreateVendorInput, UpdateVendorInput,
  CreateMaterialInwardInput, UpdateMaterialInwardInput,
  CreateBatchInput, UpdateBatchInput, SplitBatchInput,
  CreateDeliveryChallanInput, UpdateDeliveryChallanInput,
  CreateInventoryAllocationInput, UpdateInventoryAllocationInput,
  CreatePOTermInput, UpdatePOTermInput,
  CreateCustomerInput,
  CreateStockRegisterInput, UpdateStockRegisterInput,
  CreateMaterialIssueInput, UpdateMaterialIssueInput,
  CreateMaterialReturnInput, UpdateMaterialReturnInput,
  CreateMaterialReturnedNoteInput, UpdateMaterialReturnedNoteInput,
  CreateMaterialRequirementInput, UpdateMaterialRequirementInput,
  CreateRejectionReturnInput, UpdateRejectionReturnInput, ReturnPurchaseInwardInput,
  CreatePurchaseInwardInput, UpdatePurchaseInwardInput, InspectPurchaseInwardInput,
  CreateLocationInput, UpdateLocationInput,
}
