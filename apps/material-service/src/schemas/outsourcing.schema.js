const { z } = require('zod')
const { extendZodWithOpenApi } = require('@asteasolutions/zod-to-openapi')
const { registry } = require('./registry')

extendZodWithOpenApi(z)

const OutsourcingOrderLineMaterialInput = z.object({
  partId: z.string().uuid().nullish(),
  partNo: z.string().min(1),
  partName: z.string().nullish(),
  revision: z.string().max(50).nullish(),
  make: z.unknown().nullish(),
  manufacturingNo: z.unknown().nullish(),
  quantityRequired: z.number().positive(),
  unit: z.string().min(1).max(50),
  sequenceNo: z.coerce.number().int().nonnegative().nullish(),
})

const OutsourcingOrderItemInput = z.object({
  productId: z.string().uuid(),
  productNo: z.string().nullish(),
  productName: z.string().nullish(),
  subAssemblyId: z.string().uuid(),
  subAssemblyCode: z.string().nullish(),
  subAssemblyName: z.string().nullish(),
  description: z.string().nullish(),
  revision: z.string().nullish(),
  quantity: z.number().positive(),
  unit: z.string().max(50).nullish(),
  requiredDate: z.string().nullish(),
  note: z.string().nullish(),
  unitPrice: z.number().min(0).nullish(),
  discount: z.number().min(0).nullish().default(0),
  taxableAmount: z.number().min(0).nullish(),
  materials: z.array(OutsourcingOrderLineMaterialInput).nullish(),
})

const CreateOutsourcingOrderInput = z.object({
  outsourcingPoNumber: z.string().min(1).max(100).openapi({ example: 'OPO-2026-001' }),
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
  items: z.array(OutsourcingOrderItemInput).min(1),
  termIds: z.array(z.string().uuid()).nullish(),
}).openapi('CreateOutsourcingOrderInput')

const UpdateOutsourcingOrderInput = CreateOutsourcingOrderInput.partial().openapi('UpdateOutsourcingOrderInput')

const OutsourcingInwardLineInput = z.object({
  outsourcingOrderLineId: z.string().uuid(),
  productId: z.string().uuid().nullish(),
  productNo: z.string().nullish(),
  productName: z.string().nullish(),
  subAssemblyId: z.string().uuid().nullish(),
  subAssemblyCode: z.string().nullish(),
  subAssemblyName: z.string().nullish(),
  description: z.string().nullish(),
  revision: z.string().nullish(),
  quantityOrdered: z.number().nonnegative().nullish(),
  quantityReceived: z.number().positive(),
  unit: z.string().max(50).nullish(),
  requiredDate: z.string().nullish(),
})

const CreateOutsourcingInwardInput = z.object({
  outsourcingOrderId: z.string().uuid(),
  supplierId: z.string().uuid().nullish(),
  supplierName: z.string().min(1),
  orderNumber: z.string().min(1),
  dcReference: z.string().nullish(),
  dcDate: z.string().nullish(),
  status: z.string().nullish().default('open'),
  notes: z.string().nullish(),
  lines: z.array(OutsourcingInwardLineInput).min(1),
}).openapi('CreateOutsourcingInwardInput')

const UpdateOutsourcingInwardInput = CreateOutsourcingInwardInput.partial().openapi('UpdateOutsourcingInwardInput')

const InspectOutsourcingInwardLineInput = z.object({
  outsourcingInwardLineId: z.string().uuid(),
  quantityAccepted: z.number().nonnegative(),
  quantityRejected: z.number().nonnegative().default(0),
  rejectionReason: z.string().nullish(),
})

const InspectOutsourcingInwardInput = z.object({
  inspectedBy: z.string().min(1),
  lines: z.array(InspectOutsourcingInwardLineInput).min(1),
}).openapi('InspectOutsourcingInwardInput')

registry.register('CreateOutsourcingOrderInput', CreateOutsourcingOrderInput)
registry.register('CreateOutsourcingInwardInput', CreateOutsourcingInwardInput)
registry.register('InspectOutsourcingInwardInput', InspectOutsourcingInwardInput)

module.exports = {
  CreateOutsourcingOrderInput,
  UpdateOutsourcingOrderInput,
  CreateOutsourcingInwardInput,
  UpdateOutsourcingInwardInput,
  InspectOutsourcingInwardInput,
}
