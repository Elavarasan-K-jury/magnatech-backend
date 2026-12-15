const { z } = require('zod')
const { extendZodWithOpenApi } = require('@asteasolutions/zod-to-openapi')
const { registry } = require('./registry')

extendZodWithOpenApi(z)

const requiredString = (example) =>
  z.preprocess((v) => (v === '' || v === null ? undefined : v), z.string().min(1)).openapi({ example })

/* ─────────── SALES CUSTOMER ─────────── */

const CreateSalesCustomerInput = z.object({
  customerName: requiredString('Acme Corp'),
  customerId: requiredString('CUST-001'),
  contactPerson1: requiredString('John Doe'),
  contactPerson2: z.string().nullish().openapi({ example: 'Jane Doe' }),
  phone1: requiredString('+9988776655'),
  phone2: z.string().nullish().openapi({ example: '+9988776655' }),
  email1: z.preprocess((v) => (v === '' || v === null ? undefined : v), z.string().email().nullish()).openapi({ example: 'john@acme.com' }),
  email2: z.preprocess((v) => (v === '' || v === null ? undefined : v), z.string().email().nullish()).openapi({ example: 'jane@acme.com' }),
  addressLine1: requiredString('123 Main St'),
  addressLine2: requiredString('Andheri East'),
  addressLine3: z.string().nullish().openapi({ example: 'Mumbai' }),
  addressLine4: z.string().nullish().openapi({ example: 'Maharashtra' }),
  country: z.string().nullish().openapi({ example: 'India' }),
  pincode: z.string().nullish().openapi({ example: '400001' }),
  state: z.string().nullish().openapi({ example: 'Maharashtra' }),
  sameBillingShipping: z.boolean().nullish().default(true).openapi({ example: true }),
  shippingAddressLine1: z.string().nullish().openapi({ example: '456 Warehouse Rd' }),
  shippingAddressLine2: z.string().nullish().openapi({ example: 'Pune Hadapsar' }),
  shippingAddressLine3: z.string().nullish().openapi({ example: 'Pune' }),
  shippingAddressLine4: z.string().nullish().openapi({ example: 'Maharashtra' }),
  shippingCountry: z.string().nullish().openapi({ example: 'India' }),
  shippingPincode: z.string().nullish().openapi({ example: '411013' }),
  shippingState: z.string().nullish().openapi({ example: 'Maharashtra' }),
  shippingGstinNo: z.string().nullish().openapi({ example: '27AABCU9603R1ZN' }),
  gstinNo: z.string().nullish().openapi({ example: '27AABCU9603R1ZN' }),
  panNo: z.string().nullish().openapi({ example: 'ABCDE1234F' }),
  isCustomerActive: z.boolean().default(true).openapi({ example: true }),
  customerSegment: z.string().nullish().default('Aerospace').openapi({ example: 'Aerospace' }),
}).openapi('CreateSalesCustomerInput')

const updateOptionalString = (example) =>
  z.preprocess((v) => (v === '' || v === null ? undefined : v), z.string().trim().min(1).optional()).openapi({ example })

const UpdateSalesCustomerInput = CreateSalesCustomerInput.partial()
  .extend({
    addressLine1: updateOptionalString('123 Main St'),
    addressLine2: updateOptionalString('Andheri East'),
    gstinNo: updateOptionalString('27AABCU9603R1ZN'),
  })
  .openapi('UpdateSalesCustomerInput')

/* ─────────── QUOTATION ─────────── */

const CreateQuotationInput = z.object({
  quotationReference: z.string().min(1).openapi({ example: 'QTN-2024-001' }),
  date: z.string().nullish().openapi({ example: '2024-01-15' }),
  customerName: z.string().min(1).openapi({ example: 'Acme Corp' }),
  partNumberName: z.string().nullish().openapi({ example: 'PN-1001 / Bearing' }),
  unit: z.string().nullish().openapi({ example: 'pcs' }),
  revision: z.string().nullish().openapi({ example: 'A' }),
  quantity: z.number().positive().nullish().openapi({ example: 100 }),
  price: z.number().positive().nullish().openapi({ example: 2500.00 }),
  leadTime: z.string().nullish().openapi({ example: '4 weeks' }),
  orderReceived: z.boolean().default(false).openapi({ example: false }),
}).openapi('CreateQuotationInput')

const UpdateQuotationInput = CreateQuotationInput.partial().openapi('UpdateQuotationInput')

/* ─────────── QUOTATION SAVE (header + lines) ─────────── */

const CreateQuotationLineInput = z.object({
  productId: z.string().nullish().openapi({ example: 'PRD-001' }),
  productNoName: requiredString('PRD-001 / iPhone'),
  unit: z.string().nullish().openapi({ example: 'pcs' }),
  revision: z.string().nullish().openapi({ example: 'A' }),
  quantity: z.number().positive().nullish().openapi({ example: 100 }),
  price: z.number().positive().nullish().openapi({ example: 2500.00 }),
  leadTime: z.string().nullish().openapi({ example: '4 weeks' }),
  orderReceived: z.boolean().default(false).openapi({ example: false }),
}).openapi('CreateQuotationLineInput')

const UpdateQuotationLineInput = CreateQuotationLineInput.partial().openapi('UpdateQuotationLineInput')

const CustomerOrderAttachmentInput = z.object({
  name: z.string().min(1).openapi({ example: 'drawing.pdf' }),
  url: z.string().min(1).openapi({ example: '/uploads/drawing.pdf' }),
  key: z.string().nullish(),
  mimetype: z.string().nullish(),
  size: z.coerce.number().nonnegative().nullish(),
}).openapi('CustomerOrderAttachmentInput')

const CreateCustomerOrderLineInput = z.object({
  productId: z.string().nullish().openapi({ example: 'PRD-001' }),
  productNoName: requiredString('PRD-001 / iPhone'),
  unit: z.string().nullish().openapi({ example: 'pcs' }),
  revision: z.string().nullish().openapi({ example: 'A' }),
  quantity: z.number().positive().nullish().openapi({ example: 50 }),
  price: z.number().min(0).nullish().openapi({ example: 25.00 }),
  orderQuantity: z.number().min(0).nullish().openapi({ example: 50 }),
  agreedQuantity: z.number().min(0).nullish().openapi({ example: 45 }),
  agreedDate: z.string().nullish().openapi({ example: '2024-03-01' }),
  deliveryDate: z.string().nullish().openapi({ example: '2024-03-15' }),
  requiredDate: z.string().nullish().openapi({ example: '2024-03-10' }),
  attachments: z.array(CustomerOrderAttachmentInput).nullish(),
}).openapi('CreateCustomerOrderLineInput')

const UpdateCustomerOrderLineInput = CreateCustomerOrderLineInput.partial().openapi('UpdateCustomerOrderLineInput')

const SaveQuotationInput = z.object({
  header: z.object({
    quotationReference: z.string().min(1).openapi({ example: 'QTN-2024-001' }),
    date: z.string().nullish().openapi({ example: '2024-01-15' }),
    customerName: z.string().min(1).openapi({ example: 'Acme Corp' }),
  }),
  lines: z.array(CreateQuotationLineInput).nullish(),
}).openapi('SaveQuotationInput')

const UpdateSaveQuotationInput = z.object({
  header: CreateQuotationInput.partial().optional(),
  lines: z.array(UpdateQuotationLineInput).optional(),
}).openapi('UpdateSaveQuotationInput')

/* ─────────── CUSTOMER ORDER ─────────── */

const CreateCustomerOrderInput = z.object({
  orderNumber: z.string().min(1).openapi({ example: 'CO-2024-001' }),
  date: z.string().nullish().openapi({ example: '2024-02-01' }),
  customerName: z.string().min(1).openapi({ example: 'Acme Corp' }),
  quotationReference: z.string().nullish().openapi({ example: 'QTN-001' }),
  productId: z.string().nullish().openapi({ example: 'PRD-001' }),
  partNumberName: z.string().nullish().openapi({ example: 'PRD-001 / iPhone' }),
  revision: z.string().nullish().openapi({ example: 'A' }),
  quantity: z.number().positive().nullish().openapi({ example: 50 }),
  price: z.number().positive().nullish().openapi({ example: 2500 }),
  orderQuantity: z.number().positive().nullish().openapi({ example: 50 }),
  agreedQuantity: z.number().positive().nullish().openapi({ example: 50 }),
  agreedDate: z.string().nullish().openapi({ example: '2024-02-10' }),
  deliveryDate: z.string().nullish().openapi({ example: '2024-03-15' }),
  requiredDate: z.string().nullish().openapi({ example: '2024-03-20' }),
  isRepeatOrder: z.boolean().nullish().openapi({ example: false }),
}).openapi('CreateCustomerOrderInput')

const UpdateCustomerOrderInput = CreateCustomerOrderInput.partial().openapi('UpdateCustomerOrderInput')

const SaveCustomerOrderInput = z.object({
  header: z.object({
    orderNumber: z.string().min(1).openapi({ example: 'CO-2024-001' }),
    date: z.string().nullish().openapi({ example: '2024-02-01' }),
    customerName: z.string().min(1).openapi({ example: 'Acme Corp' }),
    quotationReference: z.string().nullish().openapi({ example: 'QTN-001' }),
    productId: z.string().nullish().openapi({ example: 'PRD-001' }),
    partNumberName: z.string().nullish().openapi({ example: 'PRD-001 / iPhone' }),
    revision: z.string().nullish().openapi({ example: 'A' }),
    quantity: z.number().positive().nullish().openapi({ example: 50 }),
    price: z.number().positive().nullish().openapi({ example: 2500 }),
    orderQuantity: z.number().positive().nullish().openapi({ example: 50 }),
    agreedQuantity: z.number().positive().nullish().openapi({ example: 50 }),
    agreedDate: z.string().nullish().openapi({ example: '2024-02-10' }),
    deliveryDate: z.string().nullish().openapi({ example: '2024-03-15' }),
    requiredDate: z.string().nullish().openapi({ example: '2024-03-20' }),
    isRepeatOrder: z.boolean().nullish().openapi({ example: false }),
  }),
  lines: z.array(CreateCustomerOrderLineInput).nullish(),
}).openapi('SaveCustomerOrderInput')

const UpdateSaveCustomerOrderInput = z.object({
  header: CreateCustomerOrderInput.partial().optional(),
  lines: z.array(UpdateCustomerOrderLineInput).optional(),
}).openapi('UpdateSaveCustomerOrderInput')

/* ─────────── WORK ORDER / SALE ORDER ─────────── */

const CreateWorkOrderInput = z.object({
  customerOrderId: z.string().min(1).openapi({ example: 'CO-2024-001' }),
  customerOrderNumber: z.string().nullish().openapi({ example: 'CO-2024-001' }),
  productId: z.string().nullish().openapi({ example: 'PRD-001' }),
  date: z.string().nullish().openapi({ example: '2024-02-05' }),
  workOrderBatchNumber: z.string().min(1).openapi({ example: 'WO-2024-001' }),
  workOrderDate: z.string().nullish().openapi({ example: '2024-02-05' }),
  partNumberName: z.string().nullish().openapi({ example: 'PN-1001 / Bearing' }),
  unit: z.string().nullish().openapi({ example: 'pcs' }),
  revision: z.string().nullish().openapi({ example: 'A' }),
  quantity: z.number().positive().nullish().openapi({ example: 50 }),
  deliveryDate: z.string().nullish().openapi({ example: '2024-03-15' }),
}).openapi('CreateWorkOrderInput')

const UpdateWorkOrderInput = CreateWorkOrderInput.partial().openapi('UpdateWorkOrderInput')

/* ─────────── SALE INVOICE ─────────── */

const money = z.coerce.number().min(0).nullish().default(0)

const CreateSaleInvoiceLineInput = z.object({
  sequenceNo: z.coerce.number().int().min(1).nullish().default(1),
  description: requiredString('Premium Finished Goods - Type A'),
  hsnSac: z.string().nullish().openapi({ example: '84713010' }),
  unit: z.string().nullish().openapi({ example: 'Nos' }),
  quantity: z.coerce.number().min(0).nullish().default(0),
  unitPrice: money.openapi({ example: 12000 }),
  discountPercent: z.coerce.number().min(0).max(100).nullish().default(0),
  taxRate: z.coerce.number().min(0).max(100).nullish().default(0),
}).openapi('CreateSaleInvoiceLineInput')

const UpdateSaleInvoiceLineInput = CreateSaleInvoiceLineInput.partial().openapi('UpdateSaleInvoiceLineInput')

const addressBlock = {
  billingName: z.string().nullish(),
  billingLine1: z.string().nullish(),
  billingLine2: z.string().nullish(),
  billingCity: z.string().nullish(),
  billingState: z.string().nullish(),
  billingStateCode: z.string().nullish(),
  billingPincode: z.string().nullish(),
  billingGstin: z.string().nullish(),
  shippingName: z.string().nullish(),
  shippingLine1: z.string().nullish(),
  shippingLine2: z.string().nullish(),
  shippingCity: z.string().nullish(),
  shippingState: z.string().nullish(),
  shippingStateCode: z.string().nullish(),
  shippingPincode: z.string().nullish(),
  shippingGstin: z.string().nullish(),
}

const CreateSaleInvoiceInput = z.object({
  invoiceNumber: z.string().min(1).openapi({ example: 'INV-2024-001' }),
  date: z.string().nullish().openapi({ example: '2024-03-01' }),
  poReference: z.string().nullish().openapi({ example: 'PO-998231' }),
  customerName: z.string().min(1).openapi({ example: 'Acme Corp' }),
  workOrderBatchNumber: z.string().nullish().openapi({ example: 'WO-2024-001' }),
  partNumberName: z.string().nullish().openapi({ example: 'PN-1001 / Bearing' }),
  quantity: z.coerce.number().min(0).nullish(),
  amount: z.coerce.number().min(0).nullish(),
  ...addressBlock,
  taxMode: z.enum(['intra', 'inter']).nullish(),
  totalTaxable: money,
  totalDiscount: money,
  cgst: money,
  sgst: money,
  igst: money,
  cess: money,
  otherCharges: money,
  totalAmount: money,
  notes: z.string().nullish(),
  status: z.string().nullish(),
  lines: z.array(CreateSaleInvoiceLineInput).nullish(),
}).openapi('CreateSaleInvoiceInput')

const UpdateSaleInvoiceInput = CreateSaleInvoiceInput.partial().openapi('UpdateSaleInvoiceInput')

module.exports = {
  CreateSalesCustomerInput, UpdateSalesCustomerInput,
  CreateQuotationInput, UpdateQuotationInput,
  CreateQuotationLineInput, UpdateQuotationLineInput,
  SaveQuotationInput, UpdateSaveQuotationInput,
  CreateCustomerOrderInput, UpdateCustomerOrderInput,
  CreateCustomerOrderLineInput, UpdateCustomerOrderLineInput,
  SaveCustomerOrderInput, UpdateSaveCustomerOrderInput,
  CreateWorkOrderInput, UpdateWorkOrderInput,
  CreateSaleInvoiceInput, UpdateSaleInvoiceInput,
  CreateSaleInvoiceLineInput, UpdateSaleInvoiceLineInput,
}
