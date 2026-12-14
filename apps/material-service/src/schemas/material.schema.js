const { z } = require('zod')
const { extendZodWithOpenApi } = require('@asteasolutions/zod-to-openapi')
const { registry } = require('./registry')

extendZodWithOpenApi(z)

const OrderRegisterCustomerRef = z.object({
  id: z.string().uuid(),
  name: z.string(),
}).passthrough().nullish()

const CreateOrderRegisterInput = z.object({
  orderNumber: z.string().min(1).openapi({ example: 'ORD-2024-001' }),
  customerId: z.string().uuid().nullish().openapi({ example: 'uuid' }),
  contractRef: z.string().nullish().openapi({ example: 'CTR-001' }),
  description: z.string().nullish(),
  quantity: z.number().positive(),
  unit: z.string().nullish(),
  expectedDate: z.string().nullish(),
  status: z.string().nullish().default('pending'),
}).openapi('CreateOrderRegisterInput')

const UpdateOrderRegisterInput = CreateOrderRegisterInput.partial().openapi('UpdateOrderRegisterInput')

const MaterialInwardLineInput = z.object({
  partId: z.string().uuid().nullish(),
  materialCode: z.string().nullish(),
  quantity: z.number().positive(),
  unit: z.string().nullish(),
  storageRackNo: z.string().nullish(),
  rmPricePerPiece: z.number().positive().nullish(),
  heatCode: z.string().nullish(),
})

const CreateMaterialInwardInput = z.object({
  challanNo: z.string().min(1).openapi({ example: 'MI-2024-001' }),
  challanDate: z.string().nullish(),
  customerId: z.string().uuid().nullish(),
  materialType: z.string().nullish().openapi({ example: 'Customer Material' }),
  exciseChallanNo: z.string().nullish(),
  exciseChallanDate: z.string().nullish(),
  lines: z.array(MaterialInwardLineInput).min(1),
  notes: z.string().nullish(),
}).openapi('CreateMaterialInwardInput')

const UpdateMaterialInwardInput = CreateMaterialInwardInput.partial().openapi('UpdateMaterialInwardInput')

const CreateBatchInput = z.object({
  batchNumber: z.string().min(1).openapi({ example: 'BATCH-2024-001' }),
  materialInwardLineId: z.string().uuid().nullish(),
  description: z.string().nullish(),
  remarks: z.string().nullish(),
  quantity: z.number().positive(),
  unit: z.string().nullish(),
  alloyType: z.string().nullish(),
  heatNumber: z.string().nullish(),
}).openapi('CreateBatchInput')

const UpdateBatchInput = CreateBatchInput.partial().openapi('UpdateBatchInput')

const SplitBatchInput = z.object({
  childBatchNumber: z.string().min(1),
  childQuantity: z.number().positive(),
  description: z.string().nullish(),
  remarks: z.string().nullish(),
}).openapi('SplitBatchInput')

const DCLineInput = z.object({
  sourceChallanLineId: z.string().uuid().nullish(),
  description: z.string().nullish(),
  quantity: z.number().positive(),
  remarks: z.string().nullish(),
})

const CreateDeliveryChallanInput = z.object({
  dcNumber: z.string().min(1).openapi({ example: 'DC-2024-001' }),
  direction: z.enum(['to-customer', 'to-supplier']).openapi({ example: 'to-customer' }),
  customerId: z.string().uuid().nullish(),
  supplierId: z.string().uuid().nullish(),
  dcDate: z.string().nullish(),
  dcType: z.string().nullish(),
  modeOfDispatch: z.string().nullish(),
  customerReference: z.string().nullish(),
  referenceDate: z.string().nullish(),
  generalComment: z.string().nullish(),
  lines: z.array(DCLineInput).min(1),
}).openapi('CreateDeliveryChallanInput')

const UpdateDeliveryChallanInput = z.object({
  dcNumber: z.string().min(1).nullish(),
  direction: z.enum(['to-customer', 'to-supplier']).nullish(),
  customerId: z.string().uuid().nullish(),
  supplierId: z.string().uuid().nullish(),
  dcDate: z.string().nullish(),
  dcType: z.string().nullish(),
  modeOfDispatch: z.string().nullish(),
  customerReference: z.string().nullish(),
  referenceDate: z.string().nullish(),
  generalComment: z.string().nullish(),
  lines: z.array(DCLineInput).nullish(),
}).openapi('UpdateDeliveryChallanInput')

const POItemInput = z.object({
  partNumber: z.string().min(1).openapi({ example: 'PRT-001' }),
  description: z.string().nullish(),
  revision: z.string().nullish(),
  quantity: z.number().positive(),
  unit: z.string().max(50).nullish(),
  requiredDate: z.string().nullish(),
  note: z.string().nullish(),
  unitPrice: z.number().min(0).nullish(),
  discount: z.number().min(0).nullish().default(0),
  taxableAmount: z.number().min(0).nullish(),
  make: z.string().nullish(),
  manufacturer: z.string().nullish(),
})

const CreatePurchaseOrderInput = z.object({
  poNumber: z.string().min(1).max(100).openapi({ example: 'PO-2024-001' }),
  supplierId: z.string().uuid(),
  poDate: z.string().nullish(),
  supplierReference: z.string().max(500).nullish(),
  supplierReferenceDate: z.string().nullish(),
  currency: z.string().max(10).nullish().default('Rs'),
  status: z.enum(['draft', 'approved']).nullish().default('draft'),
  notes: z.string().nullish(),
  requiredDate: z.string().nullish(),
  notLaterDate: z.string().nullish(),
  cgst: z.coerce.number().min(0).nullish().default(0),
  sgst: z.coerce.number().min(0).nullish().default(0),
  igst: z.coerce.number().min(0).nullish().default(0),
  totalPayableAmount: z.coerce.number().min(0).nullish().default(0),
  hasAdvancePayment: z.boolean().nullish().default(false),
  sameBillingShipping: z.boolean().nullish().default(true),
  shippingAddressLine1: z.string().nullish(),
  shippingAddressLine2: z.string().nullish(),
  shippingAddressLine3: z.string().nullish(),
  shippingAddressLine4: z.string().nullish(),
  shippingState: z.string().max(100).nullish(),
  shippingStateCode: z.string().max(10).nullish(),
  shippingGstin: z.string().max(50).nullish(),
  deliveryNote: z.string().nullish(),
  transportMode: z.string().max(100).nullish(),
  paymentTerms: z.string().max(200).nullish(),
  items: z.array(POItemInput).min(1),
  termIds: z.array(z.string().uuid()).nullish(),
}).openapi('CreatePurchaseOrderInput')

const UpdatePurchaseOrderInput = CreatePurchaseOrderInput.partial().openapi('UpdatePurchaseOrderInput')

const CreatePurchaseOrderPaymentInput = z.object({
  paymentType: z.enum(['advance', 'full', 'balance']),
  amount: z.coerce.number().positive(),
  paymentDate: z.string().nullish(),
  reference: z.string().max(100).nullish(),
  notes: z.string().nullish(),
}).openapi('CreatePurchaseOrderPaymentInput')

const CreateVendorInput = z.object({
  name: z.string().min(1).openapi({ example: 'Acme Supply Co.' }),
  code: z.string().min(1).openapi({ example: 'VEN-001' }),
  contactPerson: z.string().nullish(),
  email: z.string().email().nullish(),
  phone: z.string().nullish(),
  address: z.string().nullish(),
  addressLine1: z.string().min(1).openapi({ example: '123 Industrial Area' }),
  addressLine2: z.string().min(1).openapi({ example: 'Phase 2' }),
  addressLine3: z.string().nullish(),
  addressLine4: z.string().nullish(),
  taxId: z.string().min(1).openapi({ example: '27AABCU9603R1ZN' }),
  gstDocUrl: z.string().nullish().openapi({ example: 'https://.../gst-certificate.pdf' }),
  panDocUrl: z.string().nullish().openapi({ example: 'https://.../pan-card.pdf' }),
  registrationFormUrl: z.string().nullish().openapi({ example: 'https://.../vendor-registration-form.pdf' }),
  supplierScope: z.string().nullish().openapi({ example: 'Raw Material' }),
  isActive: z.boolean().nullish().default(true),
}).openapi('CreateVendorInput')

const UpdateVendorInput = CreateVendorInput.partial().openapi('UpdateVendorInput')

const CreateInventoryAllocationInput = z.object({
  batchId: z.string().uuid().openapi({ example: 'uuid' }),
  workOrderId: z.string().uuid().nullish(),
  allocatedQuantity: z.number().positive(),
  allocatedTo: z.string().nullish(),
  notes: z.string().nullish(),
}).openapi('CreateInventoryAllocationInput')

const UpdateInventoryAllocationInput = CreateInventoryAllocationInput.partial().openapi('UpdateInventoryAllocationInput')

const CreatePOTermInput = z.object({
  text: z.string().min(1),
  isDefault: z.boolean().nullish().default(false),
}).openapi('CreatePOTermInput')

const UpdatePOTermInput = z.object({
  text: z.string().min(1).nullish(),
  isDefault: z.boolean().nullish(),
  isActive: z.boolean().nullish(),
}).openapi('UpdatePOTermInput')

const CreateCustomerInput = z.object({
  name: z.string().min(1),
  code: z.string().min(1),
  contactPerson: z.string().nullish(),
  email: z.string().email().nullish(),
  phone: z.string().nullish(),
  address: z.string().nullish(),
  taxId: z.string().nullish(),
}).openapi('CreateCustomerInput')

const CreateStockRegisterInput = z.object({
  partNumber: z.string().min(1).openapi({ example: 'PN-001' }),
  unit: z.string().nullish(),
  description: z.string().nullish(),
  unit: z.string().nullish(),
  locationBin: z.string().nullish(),
  currentStock: z.number().nullish(),
  reorderLevel: z.number().positive().nullish(),
  make: z.string().nullish(),
  manufacturer: z.string().nullish(),
}).openapi('CreateStockRegisterInput')

const UpdateStockRegisterInput = CreateStockRegisterInput.partial().openapi('UpdateStockRegisterInput')

const CreateLocationInput = z.object({
  name: z.string().min(1).openapi({ example: 'Aisle-01 Rack-A' }),
  code: z.string().nullish(),
  description: z.string().nullish(),
}).openapi('CreateLocationInput')

const UpdateLocationInput = CreateLocationInput.partial().openapi('UpdateLocationInput')

const CreateMaterialIssueInput = z.object({
  issueNo: z.string().min(1).openapi({ example: 'MI-2024-001' }),
  date: z.string().nullish(),
  partNumber: z.string().min(1).openapi({ example: 'PN-001' }),
  unit: z.string().nullish(),
  description: z.string().nullish(),
  quantityIssued: z.number().positive(),
  issuedTo: z.string().nullish(),
  mrNumber: z.string().nullish(),
  mrRequirementId: z.string().uuid().nullable().nullish(),
  issueType: z.enum(['direct', 'rm_picklist']).nullish().default('direct'),
  remarks: z.string().nullish(),
  make: z.string().nullish(),
  manufacturer: z.string().nullish(),
  heatCode: z.string().max(100).nullish(),
}).openapi('CreateMaterialIssueInput')

const UpdateMaterialIssueInput = CreateMaterialIssueInput.partial().openapi('UpdateMaterialIssueInput')

const RmPicklistIssueRowInput = z.object({
  outsourcingOrderLineMaterialId: z.string().uuid(),
  quantityIssued: z.number().positive(),
  make: z.string().max(200).nullish(),
  manufacturer: z.string().max(200).nullish(),
  heatCode: z.string().max(100).nullish(),
}).openapi('RmPicklistIssueRowInput')

const CreateRmPicklistIssueInput = z.object({
  issueNo: z.string().min(1).openapi({ example: 'MI-2024-001' }),
  date: z.string().nullish(),
  outsourcingOrderId: z.string().uuid(),
  remarks: z.string().nullish(),
  rows: z.array(RmPicklistIssueRowInput).min(1),
}).openapi('CreateRmPicklistIssueInput')

const SaveRmPicklistDeliveryChallanInput = z.object({
  issueNo: z.string().min(1),
  challanNo: z.string().max(100).nullish(),
  challanDate: z.string().nullish(),
  natureOfJobWork: z.string().max(500).nullish(),
  modeOfTransport: z.string().max(100).nullish(),
  issueAt: z.string().nullish(),
  expectedDuration: z.string().max(100).nullish(),
}).openapi('SaveRmPicklistDeliveryChallanInput')

const RmDeliveryChallanPartyInput = z.object({
  name: z.string().nullish(),
  address: z.string().nullish(),
  gstin: z.string().nullish(),
  state: z.string().nullish(),
}).partial().openapi('RmDeliveryChallanPartyInput')

const RmDeliveryChallanProductInput = z.object({
  productNo: z.string().nullish(),
  description: z.string().nullish(),
  revision: z.string().nullish(),
}).partial().openapi('RmDeliveryChallanProductInput')

const RmDeliveryChallanItemInput = z.object({
  partNumber: z.string().min(1),
  description: z.string().nullish(),
  heatCode: z.string().nullish(),
  quantity: z.number().nonnegative(),
  unit: z.string().nullish(),
  unitPrice: z.number().nonnegative().nullish(),
}).openapi('RmDeliveryChallanItemInput')

const ExportRmPicklistDeliveryChallanInput = z.object({
  company: RmDeliveryChallanPartyInput,
  vendor: RmDeliveryChallanPartyInput,
  product: RmDeliveryChallanProductInput,
  header: z.object({
    issueNo: z.string().min(1),
    rmPicklistNumber: z.string().nullish(),
    outsourcingPoNumber: z.string().nullish(),
    challanNo: z.string().nullish(),
    challanDate: z.string().nullish(),
    natureOfJobWork: z.string().nullish(),
    modeOfTransport: z.string().nullish(),
    issueAt: z.string().nullish(),
    expectedDuration: z.string().nullish(),
  }),
  items: z.array(RmDeliveryChallanItemInput).min(1),
}).openapi('ExportRmPicklistDeliveryChallanInput')

const CreateMaterialReturnInput = z.object({
  returnNo: z.string().min(1).openapi({ example: 'MRN-2024-001' }),
  returnNoteNo: z.string().nullish(),
  date: z.string().nullish(),
  issueNo: z.string().nullish(),
  msIssueId: z.string().uuid().nullable().nullish(),
  mrNumber: z.string().nullish(),
  partNumber: z.string().min(1).openapi({ example: 'PN-001' }),
  unit: z.string().nullish(),
  description: z.string().nullish(),
  quantityIssued: z.number().nullish(),
  quantityReturned: z.number().positive(),
  reason: z.string().nullish(),
  remarks: z.string().nullish(),
  make: z.string().nullish(),
  manufacturer: z.string().nullish(),
}).openapi('CreateMaterialReturnInput')

const UpdateMaterialReturnInput = CreateMaterialReturnInput.partial().openapi('UpdateMaterialReturnInput')

const CreateMaterialReturnedNoteInput = z.object({
  returnNoteNo: z.string().min(1).openapi({ example: 'MRN-2024-001' }),
  date: z.string().nullish(),
  mrNumber: z.string().nullish(),
  mrRequirementId: z.string().uuid().nullable().nullish(),
  workOrderBatchNumber: z.string().nullish(),
  productPartNo: z.string().nullish(),
  componentPartNo: z.string().min(1).openapi({ example: 'COMP-001' }),
  componentPartName: z.string().nullish(),
  unit: z.string().nullish(),
  quantityRequired: z.number().nullish(),
  quantityIssued: z.number().nullish(),
  quantityReturned: z.number().positive(),
  reason: z.string().nullish(),
  remarks: z.string().nullish(),
}).openapi('CreateMaterialReturnedNoteInput')

const UpdateMaterialReturnedNoteInput = CreateMaterialReturnedNoteInput.partial().openapi('UpdateMaterialReturnedNoteInput')

const SubAssemblyBreakdownInput = z.object({
  subAssemblyId: z.string().nullish(),
  code: z.string().nullish(),
  name: z.string().nullish(),
  qtyPerProduct: z.number().nonnegative().nullish(),
  qtyTotal: z.number().nonnegative().nullish(),
}).passthrough()

const CreateMaterialRequirementInput = z.object({
  mrNumber: z.string().nullish(),
  workOrderId: z.string().nullish(),
  workOrderBatchNumber: z.string().nullish(),
  batchNumber: z.string().nullish(),
  workOrderDate: z.string().nullish(),
  productPartNo: z.string().nullish(),
  productPartName: z.string().nullish(),
  componentPartNo: z.string().min(1).openapi({ example: 'COMP-001' }),
  componentPartName: z.string().nullish(),
  unit: z.string().nullish(),
  subAssemblyId: z.string().uuid().nullish(),
  subAssemblyCode: z.string().nullish(),
  subAssemblyName: z.string().nullish(),
  subAssemblyBreakdown: z.array(SubAssemblyBreakdownInput).nullish(),
  quantityRequired: z.number().positive().openapi({ example: 2 }),
  quantityTotal: z.number().positive().openapi({ example: 100 }),
  issuedQuantity: z.number().nonnegative().nullish().default(0),
  status: z.string().nullish().default('Open'),
}).openapi('CreateMaterialRequirementInput')

const UpdateMaterialRequirementInput = CreateMaterialRequirementInput.partial().openapi('UpdateMaterialRequirementInput')

const CreateRejectionReturnInput = z.object({
  rejectionNo: z.string().min(1).openapi({ example: 'RR-2024-001' }),
  date: z.string().nullish(),
  supplierName: z.string().min(1),
  partNumber: z.string().min(1).openapi({ example: 'PN-001' }),
  unit: z.string().nullish(),
  quantityRejected: z.number().positive(),
  reason: z.string().nullish(),
  returnStatus: z.string().nullish().default('pending'),
}).openapi('CreateRejectionReturnInput')

const UpdateRejectionReturnInput = CreateRejectionReturnInput.partial().openapi('UpdateRejectionReturnInput')

const ReturnLineInput = z.object({
  purchaseInwardLineId: z.string().uuid(),
  denote: z.string().min(1).openapi({ example: 'RD-001' }),
  quantityReturned: z.number().positive(),
  reason: z.string().max(500).nullable().nullish(),
})

const ReturnPurchaseInwardInput = z.object({
  returnedBy: z.string().min(1),
  lines: z.array(ReturnLineInput).min(1),
}).openapi('ReturnPurchaseInwardInput')

const PurchaseInwardLineInput = z.object({
  purchaseOrderLineId: z.string().uuid().nullable().nullish(),
  partNumber: z.string().nullable().nullish(),
  description: z.string().nullable().nullish(),
  revision: z.string().nullable().nullish(),
  quantityOrdered: z.number().nonnegative().nullable().nullish(),
  quantityReceived: z.number().positive(),
  unit: z.string().max(50).nullable().nullish(),
  requiredDate: z.string().nullable().nullish(),
  heatCode: z.string().max(100).nullable().nullish(),
})

const CreatePurchaseInwardInput = z.object({
  purchaseOrderId: z.string().uuid(),
  supplierId: z.string().uuid().nullable().nullish(),
  supplierName: z.string().min(1),
  orderNumber: z.string().min(1).openapi({ example: 'PO-2024-001' }),
  dcReference: z.string().nullable().nullish().openapi({ example: 'DC-001' }),
  dcDate: z.string().nullable().nullish(),
  status: z.string().nullable().nullish().default('open'),
  notes: z.string().nullable().nullish(),
  lines: z.array(PurchaseInwardLineInput).min(1),
}).openapi('CreatePurchaseInwardInput')

const UpdatePurchaseInwardInput = CreatePurchaseInwardInput.partial().openapi('UpdatePurchaseInwardInput')

const InspectionLineInput = z.object({
  purchaseInwardLineId: z.string().uuid(),
  quantityAccepted: z.number().nonnegative(),
  quantityRejected: z.number().nonnegative(),
  rejectionReason: z.string().max(500).nullable().nullish(),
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
registry.register('CreatePurchaseOrderPaymentInput', CreatePurchaseOrderPaymentInput)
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
  CreatePurchaseOrderInput, UpdatePurchaseOrderInput, CreatePurchaseOrderPaymentInput,
  CreateVendorInput, UpdateVendorInput,
  CreateMaterialInwardInput, UpdateMaterialInwardInput,
  CreateBatchInput, UpdateBatchInput, SplitBatchInput,
  CreateDeliveryChallanInput, UpdateDeliveryChallanInput,
  CreateInventoryAllocationInput, UpdateInventoryAllocationInput,
  CreatePOTermInput, UpdatePOTermInput,
  CreateCustomerInput,
  CreateStockRegisterInput, UpdateStockRegisterInput,
  CreateMaterialIssueInput, UpdateMaterialIssueInput,
  CreateRmPicklistIssueInput, RmPicklistIssueRowInput,
  SaveRmPicklistDeliveryChallanInput, ExportRmPicklistDeliveryChallanInput,
  RmDeliveryChallanPartyInput, RmDeliveryChallanProductInput, RmDeliveryChallanItemInput,
  CreateMaterialReturnInput, UpdateMaterialReturnInput,
  CreateMaterialReturnedNoteInput, UpdateMaterialReturnedNoteInput,
  CreateMaterialRequirementInput, UpdateMaterialRequirementInput,
  CreateRejectionReturnInput, UpdateRejectionReturnInput, ReturnPurchaseInwardInput,
  CreatePurchaseInwardInput, UpdatePurchaseInwardInput, InspectPurchaseInwardInput,
  CreateLocationInput, UpdateLocationInput,
}
